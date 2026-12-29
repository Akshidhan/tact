-- Tact Phase 1 Migration 1: Core Schema, Views, and Indexes
-- Target: Supabase PostgreSQL 17

-- 1. Private internal schema (never exposed via PostgREST Data API)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

-- Shared updated_at trigger helper
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Internal admin roster & webhook idempotency ledger (private schema)
create table if not exists private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  note text
);

create table if not exists private.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('creem', 'stripe', 'payhere')),
  event_id text not null unique,
  event_type text not null,
  processed_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb
);

-- 3. Public tables (13 SRS v2.0 entities)

-- 3.1 Users (1:1 profile linked to auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  weight_unit text not null default 'kg'
    check (weight_unit in ('kg', 'lbs')),
  default_rest integer not null default 90
    check (default_rest between 0 and 600),
  workout_days smallint[] not null default '{}'::smallint[]
    check (
      workout_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
      and array_position(workout_days, null) is null
    ),
  timezone text not null default 'UTC'
    check (char_length(trim(timezone)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger users_set_updated_at
  before update on public.users
  for each row execute function private.set_updated_at();

-- 3.2 Subscriptions (1:1 with users; server/webhook managed)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  plan_type text
    check (plan_type is null or plan_type in ('weekly', 'monthly', 'annual')),
  status text not null default 'trialing'
    check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired')),
  trial_ends_at timestamptz not null,
  current_period_end timestamptz,
  provider text not null default 'creem'
    check (provider in ('creem', 'stripe', 'payhere')),
  provider_customer_id text,
  provider_sub_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function private.set_updated_at();

-- 3.3 Global predefined machine templates (FR-2.1)
create table if not exists public.machine_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(trim(name)) > 0),
  category text not null
    check (category in ('chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'cable', 'free_weights', 'other')),
  default_settings jsonb not null default '{"attributes": []}'::jsonb
    check (
      jsonb_typeof(default_settings) = 'object'
      and jsonb_typeof(default_settings -> 'attributes') = 'array'
    ),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger machine_templates_set_updated_at
  before update on public.machine_templates
  for each row execute function private.set_updated_at();

-- 3.4 User machine configurations (FR-2.2)
create table if not exists public.user_machines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  template_id uuid references public.machine_templates(id) on delete set null,
  custom_name text not null check (char_length(trim(custom_name)) > 0),
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object'),
  notes text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_machines_set_updated_at
  before update on public.user_machines
  for each row execute function private.set_updated_at();

-- 3.5 Routines (FR-1.1 / FR-1.2)
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  description text,
  scheduled_days smallint[] not null default '{}'::smallint[]
    check (
      scheduled_days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
      and array_position(scheduled_days, null) is null
    ),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger routines_set_updated_at
  before update on public.routines
  for each row execute function private.set_updated_at();

-- 3.6 Exercises (linked optionally to user_machines; FR-3.2 / FR-3.3)
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  user_machine_id uuid references public.user_machines(id) on delete set null,
  name text not null check (char_length(trim(name)) > 0),
  muscle_group text not null check (char_length(trim(muscle_group)) > 0),
  notes text,
  photo_url text,
  timer_mode text not null default 'none'
    check (timer_mode in ('none', 'countdown', 'stopwatch')),
  default_rest_sec integer
    check (default_rest_sec is null or default_rest_sec between 0 and 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger exercises_set_updated_at
  before update on public.exercises
  for each row execute function private.set_updated_at();

-- 3.7 Routine exercises (ordered junction with target sets/reps/duration)
create table if not exists public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  routine_id uuid not null references public.routines(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  sort_order integer not null default 0 check (sort_order >= 0),
  target_sets integer not null default 3 check (target_sets between 1 and 50),
  target_reps text not null default '8-12' check (char_length(trim(target_reps)) > 0),
  duration_sec integer check (duration_sec is null or duration_sec > 0),
  created_at timestamptz not null default now()
);

-- 3.8 Workout sessions (FR-3.1 / FR-4.1)
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  routine_id uuid references public.routines(id) on delete set null,
  session_date date not null,
  all_checked boolean not null default false,
  status text not null default 'active'
    check (status in ('active', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger workout_sessions_set_updated_at
  before update on public.workout_sessions
  for each row execute function private.set_updated_at();

-- 3.9 Set logs (FR-3.1 / FR-4.1)
create table if not exists public.set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  set_number integer not null check (set_number >= 1),
  weight numeric(7, 2) check (weight is null or weight >= 0),
  reps integer check (reps is null or reps >= 0),
  duration_sec integer check (duration_sec is null or duration_sec >= 0),
  is_completed boolean not null default true,
  logged_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, exercise_id, set_number)
);

create trigger set_logs_set_updated_at
  before update on public.set_logs
  for each row execute function private.set_updated_at();

-- 3.10 Body metrics (FR-6.1 / FR-6.2)
create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  height_cm numeric(5, 2) check (height_cm is null or (height_cm > 0 and height_cm < 300)),
  weight_kg numeric(6, 2) check (weight_kg is null or (weight_kg > 0 and weight_kg < 500)),
  recorded_at timestamptz not null default now(),
  notes text,
  check (height_cm is not null or weight_kg is not null)
);

-- 3.11 Notification preferences (FR-5.1 / FR-5.2 / FR-6.2)
create table if not exists public.notification_prefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  fcm_token text,
  fcm_token_updated_at timestamptz,
  workout_reminders_enabled boolean not null default false,
  workout_time time,
  hydration_enabled boolean not null default false,
  hydration_int_hr smallint not null default 2
    check (hydration_int_hr between 1 and 12),
  measure_reminders_enabled boolean not null default false,
  measure_day text
    check (measure_day is null or measure_day in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  quotes_enabled boolean not null default true,
  quiet_hours_start time default '22:00:00',
  quiet_hours_end time default '07:00:00',
  updated_at timestamptz not null default now()
);

create trigger notification_prefs_set_updated_at
  before update on public.notification_prefs
  for each row execute function private.set_updated_at();

-- 3.12 User progress & gamification (FR-8.1 / FR-8.2)
create table if not exists public.user_progress (
  user_id uuid primary key references public.users(id) on delete cascade,
  display_name text not null default 'Athlete',
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  xp_points integer not null default 0 check (xp_points >= 0),
  weekly_xp integer not null default 0 check (weekly_xp >= 0),
  weekly_xp_week_start date,
  forge_level integer not null default 1 check (forge_level >= 1),
  last_tick_date date,
  leaderboard_opt boolean not null default false,
  updated_at timestamptz not null default now()
);

create trigger user_progress_set_updated_at
  before update on public.user_progress
  for each row execute function private.set_updated_at();

-- 3.13 Daily quotes catalog (FR-5.1)
create table if not exists public.daily_quotes (
  id uuid primary key default gen_random_uuid(),
  quote_text text not null unique,
  author text not null check (char_length(trim(author)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Security-invoker Leaderboard View (exposes only non-sensitive opted-in fields)
create or replace view public.leaderboard
with (security_invoker = true) as
select
  user_id,
  display_name,
  current_streak,
  longest_streak,
  xp_points,
  case
    when weekly_xp_week_start = date_trunc('week', timezone('UTC', now()))::date
      then weekly_xp
    else 0
  end as weekly_xp,
  forge_level,
  last_tick_date
from public.user_progress
where leaderboard_opt = true;

-- 5. Foreign Key, Composite, Partial, and JSONB Indexes

-- machine_templates
create index if not exists machine_templates_category_idx
  on public.machine_templates (category)
  where is_active = true;

-- user_machines
create index if not exists user_machines_user_updated_idx
  on public.user_machines (user_id, updated_at desc);
create index if not exists user_machines_template_id_idx
  on public.user_machines (template_id);
create index if not exists user_machines_settings_gin_idx
  on public.user_machines using gin (settings jsonb_path_ops);

-- routines
create index if not exists routines_user_created_idx
  on public.routines (user_id, created_at desc);

-- exercises
create index if not exists exercises_user_muscle_idx
  on public.exercises (user_id, muscle_group);
create index if not exists exercises_user_machine_id_idx
  on public.exercises (user_machine_id);

-- routine_exercises
create index if not exists routine_exercises_routine_order_idx
  on public.routine_exercises (routine_id, sort_order);
create index if not exists routine_exercises_exercise_id_idx
  on public.routine_exercises (exercise_id);
create index if not exists routine_exercises_user_id_idx
  on public.routine_exercises (user_id);

-- workout_sessions
create index if not exists workout_sessions_user_date_idx
  on public.workout_sessions (user_id, session_date desc);
create index if not exists workout_sessions_active_idx
  on public.workout_sessions (user_id, started_at desc)
  where status = 'active';
create index if not exists workout_sessions_routine_id_idx
  on public.workout_sessions (routine_id);

-- set_logs
create index if not exists set_logs_session_exercise_set_idx
  on public.set_logs (session_id, exercise_id, set_number);
create index if not exists set_logs_user_exercise_logged_idx
  on public.set_logs (user_id, exercise_id, logged_at desc);
create index if not exists set_logs_exercise_id_idx
  on public.set_logs (exercise_id);

-- body_metrics
create index if not exists body_metrics_user_recorded_idx
  on public.body_metrics (user_id, recorded_at desc);

-- user_progress (partial leaderboard indexes)
create index if not exists user_progress_weekly_board_idx
  on public.user_progress (weekly_xp desc, current_streak desc)
  where leaderboard_opt = true;
create index if not exists user_progress_alltime_board_idx
  on public.user_progress (xp_points desc, longest_streak desc)
  where leaderboard_opt = true;
