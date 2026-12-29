-- Tact Phase 1 Migration 3: Auth Provisioning Triggers & Domain RPC Functions

-- 1. Deterministic Forge tier mapping (SRS Section 4)
-- 1 = Raw Iron, 2 = Tempered Steel, 3 = Forged Titanium, 4 = Obsidian
create or replace function public.calculate_forge_level(p_xp integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when coalesce(p_xp, 0) >= 5000 then 4
    when coalesce(p_xp, 0) >= 2000 then 3
    when coalesce(p_xp, 0) >= 500 then 2
    else 1
  end;
$$;

revoke execute on function public.calculate_forge_level(integer) from public, anon;
grant execute on function public.calculate_forge_level(integer) to authenticated, service_role;

-- 2. Atomic signup provisioning: profile + 7-day free trial + progress + notification prefs (FR-7.1)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Athlete'
  );

  insert into public.users (id, email, display_name)
  values (new.id, coalesce(new.email, ''), v_display_name)
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, status, trial_ends_at, provider)
  values (new.id, 'trialing', now() + interval '7 days', 'creem')
  on conflict (user_id) do nothing;

  insert into public.user_progress (user_id, display_name)
  values (new.id, v_display_name)
  on conflict (user_id) do nothing;

  insert into public.notification_prefs (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 3. Keep user_progress.display_name synchronized for the security_invoker leaderboard view
create or replace function private.sync_user_progress_display_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.user_progress
  set display_name = coalesce(nullif(trim(new.display_name), ''), 'Athlete')
  where user_id = new.id;

  return new;
end;
$$;

drop trigger if exists on_user_display_name_updated on public.users;
create trigger on_user_display_name_updated
  after update of display_name on public.users
  for each row execute function private.sync_user_progress_display_name();

-- 4. Instant-revocation Admin verification RPC (never reads user_metadata)
create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.admin_users au
    where au.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_current_user_admin() from public, anon;
grant execute on function public.is_current_user_admin() to authenticated, service_role;

-- 5. Atomic workout completion + XP / streak / Forge level progression RPC (FR-1.2, FR-8.1)
create or replace function public.complete_workout_session(
  p_session_id uuid,
  p_local_date date default current_date
)
returns public.user_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_workout_days smallint[];
  v_progress public.user_progress;
  v_missed_planned_day boolean := false;
  v_new_streak integer;
  v_xp_gain integer;
  v_new_xp integer;
  v_week_start date;
  v_new_weekly_xp integer;
  v_check_date date;
begin
  v_user_id := (select auth.uid());
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not (select private.has_active_access()) then
    raise exception 'Active trial or subscription required to complete workouts'
      using errcode = '42501';
  end if;

  -- Mark owned session completed
  update public.workout_sessions
  set
    status = 'completed',
    all_checked = true,
    completed_at = coalesce(completed_at, now())
  where id = p_session_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Workout session not found' using errcode = 'P0002';
  end if;

  select u.workout_days
  into v_workout_days
  from public.users u
  where u.id = v_user_id;

  -- Lock caller's progress row to avoid concurrent double-credit races
  select *
  into v_progress
  from public.user_progress up
  where up.user_id = v_user_id
  for update;

  if not found then
    insert into public.user_progress (user_id)
    values (v_user_id)
    returning * into v_progress;
  end if;

  -- Idempotent per calendar day: do not double-award XP/streak on the same local date
  if v_progress.last_tick_date is not null and v_progress.last_tick_date >= p_local_date then
    return v_progress;
  end if;

  -- Calculate streak: rest days outside planned workout_days do not break streak
  if v_progress.last_tick_date is null then
    v_new_streak := 1;
  elsif v_progress.last_tick_date = p_local_date - 1 then
    v_new_streak := v_progress.current_streak + 1;
  elsif coalesce(array_length(v_workout_days, 1), 0) > 0 then
    v_check_date := v_progress.last_tick_date + 1;
    while v_check_date < p_local_date loop
      if extract(isodow from v_check_date)::smallint = any(v_workout_days) then
        v_missed_planned_day := true;
        exit;
      end if;
      v_check_date := v_check_date + 1;
    end loop;

    if v_missed_planned_day then
      v_new_streak := 1;
    else
      v_new_streak := v_progress.current_streak + 1;
    end if;
  else
    v_new_streak := 1;
  end if;

  -- Award +100 base XP + streak bonus (capped at +100)
  v_xp_gain := 100 + least(v_new_streak * 10, 100);
  v_new_xp := v_progress.xp_points + v_xp_gain;

  -- ISO Monday week start for weekly leaderboard rollovers
  v_week_start := date_trunc('week', p_local_date::timestamp)::date;
  if v_progress.weekly_xp_week_start = v_week_start then
    v_new_weekly_xp := v_progress.weekly_xp + v_xp_gain;
  else
    v_new_weekly_xp := v_xp_gain;
  end if;

  update public.user_progress
  set
    current_streak = v_new_streak,
    longest_streak = greatest(v_progress.longest_streak, v_new_streak),
    xp_points = v_new_xp,
    weekly_xp = v_new_weekly_xp,
    weekly_xp_week_start = v_week_start,
    forge_level = public.calculate_forge_level(v_new_xp),
    last_tick_date = p_local_date
  where user_id = v_user_id
  returning * into v_progress;

  return v_progress;
end;
$$;

revoke execute on function public.complete_workout_session(uuid, date) from public, anon;
grant execute on function public.complete_workout_session(uuid, date) to authenticated, service_role;

-- 6. Single-query previous session sets lookup for fast pre-fill (FR-3.1, SECURITY INVOKER)
create or replace function public.get_last_exercise_sets(p_exercise_ids uuid[])
returns table (
  exercise_id uuid,
  session_id uuid,
  session_date date,
  set_number integer,
  weight numeric(7, 2),
  reps integer,
  duration_sec integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with latest_sessions as (
    select distinct on (sl.exercise_id)
      sl.exercise_id,
      sl.session_id,
      ws.session_date
    from public.set_logs sl
    join public.workout_sessions ws on ws.id = sl.session_id
    where sl.user_id = (select auth.uid())
      and sl.exercise_id = any(p_exercise_ids)
      and ws.status = 'completed'
    order by sl.exercise_id, ws.session_date desc, ws.completed_at desc nulls last, sl.logged_at desc
  )
  select
    sl.exercise_id,
    sl.session_id,
    ls.session_date,
    sl.set_number,
    sl.weight,
    sl.reps,
    sl.duration_sec
  from latest_sessions ls
  join public.set_logs sl
    on sl.session_id = ls.session_id
   and sl.exercise_id = ls.exercise_id
   and sl.user_id = (select auth.uid())
  order by sl.exercise_id, sl.set_number asc;
$$;

revoke execute on function public.get_last_exercise_sets(uuid[]) from public, anon;
grant execute on function public.get_last_exercise_sets(uuid[]) to authenticated, service_role;
