import type { UserMachineSettings } from "@/lib/validations/machine";
import type { TimerMode } from "@/lib/validations/routine";
import type { WorkoutSessionStatus } from "@/lib/validations/workout";

export type SyncTableName =
  | "user_machines"
  | "routines"
  | "exercises"
  | "routine_exercises"
  | "workout_sessions"
  | "set_logs"
  | "body_metrics";

export type SyncOperationType = "upsert" | "delete";

export interface LocalUserMachine {
  id: string;
  user_id: string;
  template_id: string | null;
  custom_name: string;
  settings: UserMachineSettings;
  notes: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface LocalRoutine {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  scheduled_days: number[];
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface LocalExercise {
  id: string;
  user_id: string;
  user_machine_id: string | null;
  name: string;
  muscle_group: string;
  notes: string | null;
  photo_url: string | null;
  timer_mode: TimerMode;
  default_rest_sec: number | null;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface LocalRoutineExercise {
  id: string;
  user_id: string;
  routine_id: string;
  exercise_id: string;
  sort_order: number;
  target_sets: number;
  target_reps: string;
  duration_sec: number | null;
  created_at: string;
  synced_at: string | null;
}

export interface LocalWorkoutSession {
  id: string;
  user_id: string;
  routine_id: string | null;
  session_date: string;
  all_checked: boolean;
  status: WorkoutSessionStatus;
  started_at: string;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface LocalSetLog {
  id: string;
  user_id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  weight: number | null;
  reps: number | null;
  duration_sec: number | null;
  is_completed: boolean;
  logged_at: string;
  updated_at: string;
  synced_at: string | null;
}

export interface LocalBodyMetric {
  id: string;
  user_id: string;
  height_cm: number | null;
  weight_kg: number | null;
  recorded_at: string;
  notes: string | null;
  synced_at: string | null;
}

export interface SyncQueueItem {
  id?: number;
  table: SyncTableName;
  record_id: string;
  operation: SyncOperationType;
  payload: Record<string, unknown>;
  created_at: string;
  retries: number;
  last_error: string | null;
}
