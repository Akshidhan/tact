-- Tact Phase 1 Migration 4: Idempotent Global Catalog Seed
-- Placed in migrations/ so Supabase GitHub Integration applies it automatically
-- to BOTH production and preview branches.

-- 1. Global predefined machine templates (FR-2.1, SRS Section 7.1 JSONB schema)
insert into public.machine_templates (slug, name, category, default_settings)
values
  (
    'lat-pulldown',
    'Lat Pulldown',
    'back',
    '{"attributes":[{"key":"seat_height","label":"Seat Height","type":"number","default":""},{"key":"thigh_pad","label":"Thigh Pad","type":"number","default":""},{"key":"attachment","label":"Attachment","type":"text","default":"Wide Bar"}]}'::jsonb
  ),
  (
    'seated-cable-row',
    'Seated Cable Row',
    'back',
    '{"attributes":[{"key":"seat_height","label":"Seat Height","type":"number","default":""},{"key":"chest_pad","label":"Chest Pad","type":"number","default":""},{"key":"attachment","label":"Attachment","type":"text","default":"V-Bar"}]}'::jsonb
  ),
  (
    'chest-press-machine',
    'Seated Chest Press',
    'chest',
    '{"attributes":[{"key":"seat_height","label":"Seat Height","type":"number","default":""},{"key":"back_pad","label":"Back Pad","type":"number","default":""},{"key":"grip_position","label":"Grip Position","type":"text","default":"Neutral"}]}'::jsonb
  ),
  (
    'pec-deck-fly',
    'Pec Deck / Rear Delt Fly',
    'chest',
    '{"attributes":[{"key":"seat_height","label":"Seat Height","type":"number","default":""},{"key":"arm_start","label":"Arm Start Pin","type":"number","default":""}]}'::jsonb
  ),
  (
    'leg-press-45',
    '45° Leg Press',
    'legs',
    '{"attributes":[{"key":"back_angle","label":"Backrest Angle","type":"number","default":""},{"key":"safety_stop","label":"Safety Stop Pin","type":"number","default":""},{"key":"foot_placement","label":"Foot Placement","type":"text","default":"Mid Shoulder-Width"}]}'::jsonb
  ),
  (
    'leg-extension',
    'Leg Extension',
    'legs',
    '{"attributes":[{"key":"back_pad","label":"Back Pad","type":"number","default":""},{"key":"shin_pad","label":"Shin Pad","type":"number","default":""},{"key":"rom_pin","label":"Range of Motion Pin","type":"number","default":""}]}'::jsonb
  ),
  (
    'lying-leg-curl',
    'Lying Leg Curl',
    'legs',
    '{"attributes":[{"key":"ankle_pad","label":"Ankle Pad","type":"number","default":""},{"key":"rom_pin","label":"Start Position Pin","type":"number","default":""}]}'::jsonb
  ),
  (
    'hack-squat',
    'Hack Squat',
    'legs',
    '{"attributes":[{"key":"safety_stop","label":"Safety Stop","type":"number","default":""},{"key":"foot_placement","label":"Foot Placement","type":"text","default":"Low Narrow"}]}'::jsonb
  ),
  (
    'shoulder-press-machine',
    'Seated Shoulder Press',
    'shoulders',
    '{"attributes":[{"key":"seat_height","label":"Seat Height","type":"number","default":""},{"key":"grip_position","label":"Grip Position","type":"text","default":"Pronated"}]}'::jsonb
  ),
  (
    'cable-crossover',
    'Dual Cable Pulley / Crossover',
    'cable',
    '{"attributes":[{"key":"pulley_height","label":"Pulley Height","type":"number","default":""},{"key":"attachment","label":"Attachment","type":"text","default":"Single D-Handle"}]}'::jsonb
  ),
  (
    'smith-machine',
    'Smith Machine',
    'free_weights',
    '{"attributes":[{"key":"bench_angle","label":"Bench Angle","type":"text","default":"Flat"},{"key":"safety_hook","label":"Safety Stop Hole","type":"number","default":""},{"key":"grip_marker","label":"Grip Marker","type":"text","default":"Ring Finger"}]}'::jsonb
  ),
  (
    'assisted-pullup-dip',
    'Assisted Pull-Up / Dip',
    'back',
    '{"attributes":[{"key":"counterweight","label":"Counterweight","type":"number","default":""},{"key":"grip_width","label":"Grip Width","type":"text","default":"Shoulder Width"}]}'::jsonb
  ),
  (
    'preacher-curl-machine',
    'Preacher Curl Machine',
    'arms',
    '{"attributes":[{"key":"seat_height","label":"Seat Height","type":"number","default":""},{"key":"arm_pad","label":"Arm Pad Pin","type":"number","default":""}]}'::jsonb
  ),
  (
    'incline-treadmill',
    'Treadmill (Incline Walk / Run)',
    'cardio',
    '{"attributes":[{"key":"incline_pct","label":"Incline (%)","type":"number","default":"12"},{"key":"speed","label":"Speed","type":"number","default":"3.0"}]}'::jsonb
  ),
  (
    'stair-climber',
    'Stair Climber',
    'cardio',
    '{"attributes":[{"key":"level","label":"Speed Level","type":"number","default":"6"}]}'::jsonb
  )
on conflict (slug) do nothing;

-- 2. Daily motivational quotes catalog (FR-5.1)
insert into public.daily_quotes (quote_text, author)
values
  ('Discipline is choosing between what you want now and what you want most.', 'Abraham Lincoln'),
  ('We are what we repeatedly do. Excellence, then, is not an act, but a habit.', 'Will Durant'),
  ('The iron never lies to you.', 'Henry Rollins'),
  ('Small daily improvements over time lead to stunning results.', 'Robin Sharma'),
  ('You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear'),
  ('Consistency beats intensity when intensity cannot be sustained.', 'Tact'),
  ('Show up on the days you least want to—those are the reps that forge your streak.', 'Tact'),
  ('Strength does not come from what you can do. It comes from overcoming what you once thought you could not.', 'Rikki Rogers'),
  ('Success is the sum of small efforts, repeated day in and day out.', 'Robert Collier'),
  ('Log the weight. Beat last week by one rep. Repeat.', 'Tact'),
  ('Motivation gets you started. Habit keeps you going.', 'Jim Ryun'),
  ('Action is the foundational key to all success.', 'Pablo Picasso'),
  ('Do something today that your future self will thank you for.', 'Sean Patrick Flanery'),
  ('The pain you feel today will be the strength you feel tomorrow.', 'Arnold Schwarzenegger'),
  ('A one-hour workout is four percent of your day.', 'Tact'),
  ('Progressive overload is just patience with a logbook.', 'Tact'),
  ('Never miss twice.', 'James Clear'),
  ('It never gets easier; you just get stronger.', 'Greg LeMond'),
  ('Your only competition is the person you were last session.', 'Tact'),
  ('Sweat is just fat crying and focus paying rent.', 'Tact'),
  ('Hard choices, easy life. Easy choices, hard life.', 'Jerzy Gregorek'),
  ('Respect the setup. Dial in your pins, brace, and lift.', 'Tact'),
  ('Don''t count the days, make the days count.', 'Muhammad Ali'),
  ('What gets measured gets improved.', 'Peter Drucker'),
  ('Every set logged is a vote for the athlete you are becoming.', 'Tact'),
  ('Energy and persistence conquer all things.', 'Benjamin Franklin'),
  ('The best training program is the one you actually finish.', 'Tact'),
  ('Hydrate, recover, and come back heavier next week.', 'Tact'),
  ('Obsession beats talent when talent skips leg day.', 'Tact'),
  ('Forge your rank one scheduled session at a time.', 'Tact')
on conflict (quote_text) do nothing;
