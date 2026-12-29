"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import {
  completeWorkoutSessionSchema,
  startWorkoutSessionSchema,
  upsertSetLogSchema,
  type CompleteWorkoutSessionInput,
  type StartWorkoutSessionInput,
  type UpsertSetLogInput,
} from "@/lib/validations/workout";
import type {
  LastExerciseSet,
  SetLog,
  UserProgress,
  WorkoutSession,
} from "@/types/database";

export function useWorkoutSessions(limit = 30) {
  return useQuery({
    queryKey: queryKeys.workouts.sessions(limit),
    queryFn: async (): Promise<WorkoutSession[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("workout_sessions")
        .select("*")
        .order("session_date", { ascending: false })
        .order("started_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data;
    },
  });
}

export function useActiveWorkoutSession() {
  return useQuery({
    queryKey: queryKeys.workouts.active(),
    queryFn: async (): Promise<WorkoutSession | null> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("workout_sessions")
        .select("*")
        .eq("status", "active")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

export function useSessionSetLogs(sessionId: string | null) {
  return useQuery({
    queryKey: queryKeys.workouts.sessionSets(sessionId ?? "none"),
    enabled: Boolean(sessionId),
    queryFn: async (): Promise<SetLog[]> => {
      if (!sessionId) return [];

      const supabase = createClient();
      const { data, error } = await supabase
        .from("set_logs")
        .select("*")
        .eq("session_id", sessionId)
        .order("set_number", { ascending: true });

      if (error) throw error;
      return data;
    },
  });
}

export function useLastExerciseSets(exerciseIds: readonly string[]) {
  return useQuery({
    queryKey: queryKeys.workouts.lastExerciseSets(exerciseIds),
    enabled: exerciseIds.length > 0,
    queryFn: async (): Promise<LastExerciseSet[]> => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_last_exercise_sets", {
        p_exercise_ids: [...exerciseIds],
      });

      if (error) throw error;
      return data;
    },
  });
}

export function useStartWorkoutSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: StartWorkoutSessionInput,
    ): Promise<WorkoutSession> => {
      const parsed = startWorkoutSessionSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("workout_sessions")
        .insert({
          ...(parsed.id ? { id: parsed.id } : {}),
          user_id: user.id,
          routine_id: parsed.routine_id ?? null,
          session_date: parsed.session_date,
          notes: parsed.notes ?? null,
          status: "active",
        })
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.workouts.active(), session);
      void queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
    },
  });
}

export function useUpsertSetLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpsertSetLogInput): Promise<SetLog> => {
      const parsed = upsertSetLogSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("set_logs")
        .upsert(
          {
            ...(parsed.id ? { id: parsed.id } : {}),
            user_id: user.id,
            session_id: parsed.session_id,
            exercise_id: parsed.exercise_id,
            set_number: parsed.set_number,
            weight: parsed.weight ?? null,
            reps: parsed.reps ?? null,
            duration_sec: parsed.duration_sec ?? null,
            is_completed: parsed.is_completed,
          },
          { onConflict: "session_id,exercise_id,set_number" },
        )
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (log) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.workouts.sessionSets(log.session_id),
      });
    },
  });
}

export function useDeleteSetLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      setId: string;
      sessionId: string;
    }): Promise<string> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("set_logs")
        .delete()
        .eq("id", params.setId);

      if (error) throw error;
      return params.sessionId;
    },
    onSuccess: (sessionId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.workouts.sessionSets(sessionId),
      });
    },
  });
}

export function useCompleteWorkoutSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: CompleteWorkoutSessionInput,
    ): Promise<UserProgress> => {
      const parsed = completeWorkoutSessionSchema.parse(input);
      const supabase = createClient();

      const { data, error } = await supabase.rpc("complete_workout_session", {
        p_session_id: parsed.session_id,
        p_local_date: parsed.local_date,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (progress) => {
      queryClient.setQueryData(queryKeys.profile.progress(), progress);
      queryClient.setQueryData(queryKeys.workouts.active(), null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.leaderboard.all,
      });
    },
  });
}
