import { z } from "zod";

export const WORKOUT_SESSION_STATUSES = [
  "active",
  "completed",
  "abandoned",
] as const;
export const workoutSessionStatusSchema = z.enum(WORKOUT_SESSION_STATUSES);
export type WorkoutSessionStatus = z.infer<typeof workoutSessionStatusSchema>;

export const isoDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");

export const startWorkoutSessionSchema = z.object({
  id: z.uuid().optional(),
  routine_id: z.uuid().nullable().optional(),
  session_date: isoDateStringSchema,
  notes: z.string().trim().max(1000).nullable().optional(),
});

export type StartWorkoutSessionInput = z.infer<
  typeof startWorkoutSessionSchema
>;

export const upsertSetLogSchema = z.object({
  id: z.uuid().optional(),
  session_id: z.uuid(),
  exercise_id: z.uuid(),
  set_number: z.number().int().min(1).max(100),
  weight: z.number().min(0).max(9999.99).nullable().optional(),
  reps: z.number().int().min(0).max(1000).nullable().optional(),
  duration_sec: z.number().int().min(0).max(86400).nullable().optional(),
  is_completed: z.boolean().default(true),
});

export type UpsertSetLogInput = z.infer<typeof upsertSetLogSchema>;

export const completeWorkoutSessionSchema = z.object({
  session_id: z.uuid(),
  local_date: isoDateStringSchema,
});

export type CompleteWorkoutSessionInput = z.infer<
  typeof completeWorkoutSessionSchema
>;
