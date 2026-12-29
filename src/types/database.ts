export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          weight_unit: "kg" | "lbs";
          default_rest: number;
          workout_days: number[];
          timezone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          weight_unit?: "kg" | "lbs";
          default_rest?: number;
          workout_days?: number[];
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          display_name?: string | null;
          weight_unit?: "kg" | "lbs";
          default_rest?: number;
          workout_days?: number[];
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan_type: "weekly" | "monthly" | "annual" | null;
          status: "trialing" | "active" | "past_due" | "canceled" | "expired";
          trial_ends_at: string;
          current_period_end: string | null;
          provider: "creem" | "stripe" | "payhere";
          provider_customer_id: string | null;
          provider_sub_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_type?: "weekly" | "monthly" | "annual" | null;
          status?: "trialing" | "active" | "past_due" | "canceled" | "expired";
          trial_ends_at: string;
          current_period_end?: string | null;
          provider?: "creem" | "stripe" | "payhere";
          provider_customer_id?: string | null;
          provider_sub_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          plan_type?: "weekly" | "monthly" | "annual" | null;
          status?: "trialing" | "active" | "past_due" | "canceled" | "expired";
          trial_ends_at?: string;
          current_period_end?: string | null;
          provider?: "creem" | "stripe" | "payhere";
          provider_customer_id?: string | null;
          provider_sub_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      machine_templates: {
        Row: {
          id: string;
          slug: string;
          name: string;
          category:
            | "chest"
            | "back"
            | "legs"
            | "shoulders"
            | "arms"
            | "core"
            | "cardio"
            | "cable"
            | "free_weights"
            | "other";
          default_settings: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          category:
            | "chest"
            | "back"
            | "legs"
            | "shoulders"
            | "arms"
            | "core"
            | "cardio"
            | "cable"
            | "free_weights"
            | "other";
          default_settings?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          category?:
            | "chest"
            | "back"
            | "legs"
            | "shoulders"
            | "arms"
            | "core"
            | "cardio"
            | "cable"
            | "free_weights"
            | "other";
          default_settings?: Json;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_machines: {
        Row: {
          id: string;
          user_id: string;
          template_id: string | null;
          custom_name: string;
          settings: Json;
          notes: string | null;
          photo_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          template_id?: string | null;
          custom_name: string;
          settings?: Json;
          notes?: string | null;
          photo_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          template_id?: string | null;
          custom_name?: string;
          settings?: Json;
          notes?: string | null;
          photo_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_machines_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_machines_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "machine_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      routines: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          scheduled_days: number[];
          is_archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          scheduled_days?: number[];
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          scheduled_days?: number[];
          is_archived?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "routines_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exercises: {
        Row: {
          id: string;
          user_id: string;
          user_machine_id: string | null;
          name: string;
          muscle_group: string;
          notes: string | null;
          photo_url: string | null;
          timer_mode: "none" | "countdown" | "stopwatch";
          default_rest_sec: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          user_machine_id?: string | null;
          name: string;
          muscle_group: string;
          notes?: string | null;
          photo_url?: string | null;
          timer_mode?: "none" | "countdown" | "stopwatch";
          default_rest_sec?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_machine_id?: string | null;
          name?: string;
          muscle_group?: string;
          notes?: string | null;
          photo_url?: string | null;
          timer_mode?: "none" | "countdown" | "stopwatch";
          default_rest_sec?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercises_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exercises_user_machine_id_fkey";
            columns: ["user_machine_id"];
            isOneToOne: false;
            referencedRelation: "user_machines";
            referencedColumns: ["id"];
          },
        ];
      };
      routine_exercises: {
        Row: {
          id: string;
          user_id: string;
          routine_id: string;
          exercise_id: string;
          sort_order: number;
          target_sets: number;
          target_reps: string;
          duration_sec: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          routine_id: string;
          exercise_id: string;
          sort_order?: number;
          target_sets?: number;
          target_reps?: string;
          duration_sec?: number | null;
          created_at?: string;
        };
        Update: {
          routine_id?: string;
          exercise_id?: string;
          sort_order?: number;
          target_sets?: number;
          target_reps?: string;
          duration_sec?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "routine_exercises_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "routine_exercises_routine_id_fkey";
            columns: ["routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "routine_exercises_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      workout_sessions: {
        Row: {
          id: string;
          user_id: string;
          routine_id: string | null;
          session_date: string;
          all_checked: boolean;
          status: "active" | "completed" | "abandoned";
          started_at: string;
          completed_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          routine_id?: string | null;
          session_date: string;
          all_checked?: boolean;
          status?: "active" | "completed" | "abandoned";
          started_at?: string;
          completed_at?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          routine_id?: string | null;
          session_date?: string;
          all_checked?: boolean;
          status?: "active" | "completed" | "abandoned";
          completed_at?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workout_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "workout_sessions_routine_id_fkey";
            columns: ["routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["id"];
          },
        ];
      };
      set_logs: {
        Row: {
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
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id: string;
          exercise_id: string;
          set_number: number;
          weight?: number | null;
          reps?: number | null;
          duration_sec?: number | null;
          is_completed?: boolean;
          logged_at?: string;
          updated_at?: string;
        };
        Update: {
          set_number?: number;
          weight?: number | null;
          reps?: number | null;
          duration_sec?: number | null;
          is_completed?: boolean;
          logged_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "set_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "set_logs_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "workout_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "set_logs_exercise_id_fkey";
            columns: ["exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["id"];
          },
        ];
      };
      body_metrics: {
        Row: {
          id: string;
          user_id: string;
          height_cm: number | null;
          weight_kg: number | null;
          recorded_at: string;
          notes: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          height_cm?: number | null;
          weight_kg?: number | null;
          recorded_at?: string;
          notes?: string | null;
        };
        Update: {
          height_cm?: number | null;
          weight_kg?: number | null;
          recorded_at?: string;
          notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "body_metrics_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_prefs: {
        Row: {
          id: string;
          user_id: string;
          fcm_token: string | null;
          fcm_token_updated_at: string | null;
          workout_reminders_enabled: boolean;
          workout_time: string | null;
          hydration_enabled: boolean;
          hydration_int_hr: number;
          measure_reminders_enabled: boolean;
          measure_day: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" | null;
          quotes_enabled: boolean;
          quiet_hours_start: string | null;
          quiet_hours_end: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          fcm_token?: string | null;
          fcm_token_updated_at?: string | null;
          workout_reminders_enabled?: boolean;
          workout_time?: string | null;
          hydration_enabled?: boolean;
          hydration_int_hr?: number;
          measure_reminders_enabled?: boolean;
          measure_day?: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" | null;
          quotes_enabled?: boolean;
          quiet_hours_start?: string | null;
          quiet_hours_end?: string | null;
          updated_at?: string;
        };
        Update: {
          fcm_token?: string | null;
          fcm_token_updated_at?: string | null;
          workout_reminders_enabled?: boolean;
          workout_time?: string | null;
          hydration_enabled?: boolean;
          hydration_int_hr?: number;
          measure_reminders_enabled?: boolean;
          measure_day?: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun" | null;
          quotes_enabled?: boolean;
          quiet_hours_start?: string | null;
          quiet_hours_end?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_prefs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_progress: {
        Row: {
          user_id: string;
          display_name: string;
          current_streak: number;
          longest_streak: number;
          xp_points: number;
          weekly_xp: number;
          weekly_xp_week_start: string | null;
          forge_level: number;
          last_tick_date: string | null;
          leaderboard_opt: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          display_name?: string;
          current_streak?: number;
          longest_streak?: number;
          xp_points?: number;
          weekly_xp?: number;
          weekly_xp_week_start?: string | null;
          forge_level?: number;
          last_tick_date?: string | null;
          leaderboard_opt?: boolean;
          updated_at?: string;
        };
        Update: {
          display_name?: string;
          current_streak?: number;
          longest_streak?: number;
          xp_points?: number;
          weekly_xp?: number;
          weekly_xp_week_start?: string | null;
          forge_level?: number;
          last_tick_date?: string | null;
          leaderboard_opt?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      daily_quotes: {
        Row: {
          id: string;
          quote_text: string;
          author: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          quote_text: string;
          author: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          quote_text?: string;
          author?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
    };
    Views: {
      leaderboard: {
        Row: {
          user_id: string;
          display_name: string;
          current_streak: number;
          longest_streak: number;
          xp_points: number;
          weekly_xp: number;
          forge_level: number;
          last_tick_date: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      calculate_forge_level: {
        Args: {
          p_xp: number;
        };
        Returns: number;
      };
      is_current_user_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      complete_workout_session: {
        Args: {
          p_session_id: string;
          p_local_date?: string;
        };
        Returns: Database["public"]["Tables"]["user_progress"]["Row"];
      };
      get_last_exercise_sets: {
        Args: {
          p_exercise_ids: string[];
        };
        Returns: {
          exercise_id: string;
          session_id: string;
          session_date: string;
          set_number: number;
          weight: number | null;
          reps: number | null;
          duration_sec: number | null;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type TableRow<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TableUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

export type UserProfile = TableRow<"users">;
export type Subscription = TableRow<"subscriptions">;
export type MachineTemplate = TableRow<"machine_templates">;
export type UserMachine = TableRow<"user_machines">;
export type Routine = TableRow<"routines">;
export type Exercise = TableRow<"exercises">;
export type RoutineExercise = TableRow<"routine_exercises">;
export type WorkoutSession = TableRow<"workout_sessions">;
export type SetLog = TableRow<"set_logs">;
export type BodyMetric = TableRow<"body_metrics">;
export type NotificationPrefs = TableRow<"notification_prefs">;
export type UserProgress = TableRow<"user_progress">;
export type DailyQuote = TableRow<"daily_quotes">;
export type LeaderboardEntry = Database["public"]["Views"]["leaderboard"]["Row"];
export type LastExerciseSet =
  Database["public"]["Functions"]["get_last_exercise_sets"]["Returns"][number];
