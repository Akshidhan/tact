-- Tact Phase 1 Migration 2: Row-Level Security Policies & Explicit 2026 Grants
-- Addresses Supabase's explicit-GRANT requirement for newly created public tables.

-- 1. Private helper for subscription/trial write gating (SRS Section 3)
-- Runs as SECURITY DEFINER in non-exposed private schema; checks only caller's auth.uid().
create or replace function private.has_active_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = (select auth.uid())
      and (
        s.status = 'active'
        or (s.status = 'trialing' and s.trial_ends_at > now())
      )
  );
$$;

-- Allow RLS policies evaluated under authenticated role to invoke private.has_active_access(),
-- while keeping all tables in private schema completely inaccessible to anon/authenticated.
grant usage on schema private to authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke execute on function private.has_active_access() from public, anon;
grant execute on function private.has_active_access() to authenticated, service_role;

-- 2. Enable Row-Level Security on ALL 13 public tables
alter table public.users enable row level security;
alter table public.subscriptions enable row level security;
alter table public.machine_templates enable row level security;
alter table public.user_machines enable row level security;
alter table public.routines enable row level security;
alter table public.exercises enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.set_logs enable row level security;
alter table public.body_metrics enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.user_progress enable row level security;
alter table public.daily_quotes enable row level security;

-- 3. Explicit Least-Privilege Grants (Zero grants to anon)
revoke all on public.users from public, anon, authenticated;
revoke all on public.subscriptions from public, anon, authenticated;
revoke all on public.machine_templates from public, anon, authenticated;
revoke all on public.user_machines from public, anon, authenticated;
revoke all on public.routines from public, anon, authenticated;
revoke all on public.exercises from public, anon, authenticated;
revoke all on public.routine_exercises from public, anon, authenticated;
revoke all on public.workout_sessions from public, anon, authenticated;
revoke all on public.set_logs from public, anon, authenticated;
revoke all on public.body_metrics from public, anon, authenticated;
revoke all on public.notification_prefs from public, anon, authenticated;
revoke all on public.user_progress from public, anon, authenticated;
revoke all on public.daily_quotes from public, anon, authenticated;
revoke all on public.leaderboard from public, anon, authenticated;

-- Service role full access across all tables and views
grant all on public.users to service_role;
grant all on public.subscriptions to service_role;
grant all on public.machine_templates to service_role;
grant all on public.user_machines to service_role;
grant all on public.routines to service_role;
grant all on public.exercises to service_role;
grant all on public.routine_exercises to service_role;
grant all on public.workout_sessions to service_role;
grant all on public.set_logs to service_role;
grant all on public.body_metrics to service_role;
grant all on public.notification_prefs to service_role;
grant all on public.user_progress to service_role;
grant all on public.daily_quotes to service_role;
grant select on public.leaderboard to service_role;
grant all on private.admin_users to service_role;
grant all on private.webhook_events to service_role;

-- Authenticated role: least-privilege per table
grant select, update (display_name, weight_unit, default_rest, workout_days, timezone)
  on public.users to authenticated;
grant select on public.subscriptions to authenticated;
grant select on public.machine_templates to authenticated;
grant select on public.daily_quotes to authenticated;
grant select on public.leaderboard to authenticated;

grant select, update on public.notification_prefs to authenticated;
grant select, update (leaderboard_opt) on public.user_progress to authenticated;

grant select, insert, update, delete on public.user_machines to authenticated;
grant select, insert, update, delete on public.routines to authenticated;
grant select, insert, update, delete on public.exercises to authenticated;
grant select, insert, update, delete on public.routine_exercises to authenticated;
grant select, insert, update, delete on public.workout_sessions to authenticated;
grant select, insert, update, delete on public.set_logs to authenticated;
grant select, insert, update, delete on public.body_metrics to authenticated;

-- 4. RLS Policies

-- 4.1 users
create policy "users_select_own"
  on public.users for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "users_update_own"
  on public.users for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 4.2 subscriptions (read-only for authenticated)
create policy "subscriptions_select_own"
  on public.subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.3 machine_templates (read-only catalog for authenticated)
create policy "machine_templates_select_active"
  on public.machine_templates for select
  to authenticated
  using (is_active = true);

-- 4.4 daily_quotes (read-only catalog for authenticated)
create policy "daily_quotes_select_active"
  on public.daily_quotes for select
  to authenticated
  using (is_active = true);

-- 4.5 user_machines (read always; write requires active trial or subscription)
create policy "user_machines_select_own"
  on public.user_machines for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_machines_insert_own"
  on public.user_machines for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  );

create policy "user_machines_update_own"
  on public.user_machines for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  );

create policy "user_machines_delete_own"
  on public.user_machines for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.6 routines
create policy "routines_select_own"
  on public.routines for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "routines_insert_own"
  on public.routines for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  );

create policy "routines_update_own"
  on public.routines for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  );

create policy "routines_delete_own"
  on public.routines for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.7 exercises (verifies user_machine_id ownership when linked)
create policy "exercises_select_own"
  on public.exercises for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "exercises_insert_own"
  on public.exercises for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and (
      user_machine_id is null
      or exists (
        select 1 from public.user_machines um
        where um.id = user_machine_id
          and um.user_id = (select auth.uid())
      )
    )
  );

create policy "exercises_update_own"
  on public.exercises for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and (
      user_machine_id is null
      or exists (
        select 1 from public.user_machines um
        where um.id = user_machine_id
          and um.user_id = (select auth.uid())
      )
    )
  );

create policy "exercises_delete_own"
  on public.exercises for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.8 routine_exercises (verifies both routine & exercise belong to caller)
create policy "routine_exercises_select_own"
  on public.routine_exercises for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "routine_exercises_insert_own"
  on public.routine_exercises for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and exists (
      select 1 from public.routines r
      where r.id = routine_id and r.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.user_id = (select auth.uid())
    )
  );

create policy "routine_exercises_update_own"
  on public.routine_exercises for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and exists (
      select 1 from public.routines r
      where r.id = routine_id and r.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.user_id = (select auth.uid())
    )
  );

create policy "routine_exercises_delete_own"
  on public.routine_exercises for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.9 workout_sessions (verifies routine ownership when linked)
create policy "workout_sessions_select_own"
  on public.workout_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "workout_sessions_insert_own"
  on public.workout_sessions for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and (
      routine_id is null
      or exists (
        select 1 from public.routines r
        where r.id = routine_id and r.user_id = (select auth.uid())
      )
    )
  );

create policy "workout_sessions_update_own"
  on public.workout_sessions for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and (
      routine_id is null
      or exists (
        select 1 from public.routines r
        where r.id = routine_id and r.user_id = (select auth.uid())
      )
    )
  );

create policy "workout_sessions_delete_own"
  on public.workout_sessions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.10 set_logs (verifies session & exercise ownership)
create policy "set_logs_select_own"
  on public.set_logs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "set_logs_insert_own"
  on public.set_logs for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and exists (
      select 1 from public.workout_sessions ws
      where ws.id = session_id and ws.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.user_id = (select auth.uid())
    )
  );

create policy "set_logs_update_own"
  on public.set_logs for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
    and exists (
      select 1 from public.workout_sessions ws
      where ws.id = session_id and ws.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.user_id = (select auth.uid())
    )
  );

create policy "set_logs_delete_own"
  on public.set_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.11 body_metrics (strictly private to owning user)
create policy "body_metrics_select_own"
  on public.body_metrics for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "body_metrics_insert_own"
  on public.body_metrics for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  );

create policy "body_metrics_update_own"
  on public.body_metrics for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  )
  with check (
    (select auth.uid()) = user_id
    and (select private.has_active_access())
  );

create policy "body_metrics_delete_own"
  on public.body_metrics for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4.12 notification_prefs (always readable/editable by own user, even if expired)
create policy "notification_prefs_select_own"
  on public.notification_prefs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "notification_prefs_update_own"
  on public.notification_prefs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 4.13 user_progress (own row or opted-in leaderboard rows; column-limited update to leaderboard_opt)
create policy "user_progress_select_own_or_opted_in"
  on public.user_progress for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or leaderboard_opt = true
  );

create policy "user_progress_update_own"
  on public.user_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
