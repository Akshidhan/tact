import { Dexie, type EntityTable } from "dexie";
import type {
  LocalBodyMetric,
  LocalExercise,
  LocalRoutine,
  LocalRoutineExercise,
  LocalSetLog,
  LocalUserMachine,
  LocalWorkoutSession,
  SyncQueueItem,
} from "@/lib/db/types";

export class TactDatabase extends Dexie {
  userMachines!: EntityTable<LocalUserMachine, "id">;
  routines!: EntityTable<LocalRoutine, "id">;
  exercises!: EntityTable<LocalExercise, "id">;
  routineExercises!: EntityTable<LocalRoutineExercise, "id">;
  workoutSessions!: EntityTable<LocalWorkoutSession, "id">;
  setLogs!: EntityTable<LocalSetLog, "id">;
  bodyMetrics!: EntityTable<LocalBodyMetric, "id">;
  syncQueue!: EntityTable<SyncQueueItem, "id">;

  constructor() {
    super("tact");

    this.version(1).stores({
      userMachines: "id, user_id, template_id, updated_at, synced_at",
      routines: "id, user_id, is_archived, updated_at, synced_at",
      exercises: "id, user_id, user_machine_id, muscle_group, synced_at",
      routineExercises: "id, user_id, routine_id, exercise_id, [routine_id+sort_order], synced_at",
      workoutSessions:
        "id, user_id, routine_id, session_date, status, [user_id+session_date], synced_at",
      setLogs:
        "id, user_id, session_id, exercise_id, [session_id+exercise_id+set_number], [user_id+exercise_id+logged_at], synced_at",
      bodyMetrics: "id, user_id, recorded_at, [user_id+recorded_at], synced_at",
      syncQueue: "++id, table, record_id, created_at",
    });
  }
}

let dbInstance: TactDatabase | null = null;

export function getDb(): TactDatabase {
  if (typeof window === "undefined") {
    throw new Error("TactDatabase can only be accessed in the browser.");
  }

  if (!dbInstance) {
    dbInstance = new TactDatabase();
  }

  return dbInstance;
}

export * from "@/lib/db/types";
