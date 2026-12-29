import { z } from "zod";

// ISO weekdays: 1 = Monday .. 7 = Sunday
export const isoWeekdaySchema = z.number().int().min(1).max(7);

export const isoWeekdayArraySchema = z
  .array(isoWeekdaySchema)
  .max(7)
  .transform((days) => Array.from(new Set(days)).sort((a, b) => a - b));

export const TIMER_MODES = ["none", "countdown", "stopwatch"] as const;
export const timerModeSchema = z.enum(TIMER_MODES);
export type TimerMode = z.infer<typeof timerModeSchema>;

export const upsertRoutineSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Routine name is required").max(100),
  description: z.string().trim().max(500).nullable().optional(),
  scheduled_days: isoWeekdayArraySchema.default([]),
  is_archived: z.boolean().optional(),
});

export type UpsertRoutineInput = z.infer<typeof upsertRoutineSchema>;

export const upsertExerciseSchema = z.object({
  id: z.uuid().optional(),
  user_machine_id: z.uuid().nullable().optional(),
  name: z.string().trim().min(1, "Exercise name is required").max(100),
  muscle_group: z.string().trim().min(1, "Muscle group is required").max(60),
  notes: z.string().trim().max(500).nullable().optional(),
  photo_url: z.url().nullable().optional(),
  timer_mode: timerModeSchema.default("none"),
  default_rest_sec: z.number().int().min(0).max(600).nullable().optional(),
});

export type UpsertExerciseInput = z.infer<typeof upsertExerciseSchema>;

export const routineExerciseItemSchema = z.object({
  id: z.uuid().optional(),
  exercise_id: z.uuid(),
  sort_order: z.number().int().min(0),
  target_sets: z.number().int().min(1).max(50).default(3),
  target_reps: z.string().trim().min(1).max(32).default("8-12"),
  duration_sec: z.number().int().positive().max(7200).nullable().optional(),
});

export type RoutineExerciseItemInput = z.infer<typeof routineExerciseItemSchema>;
