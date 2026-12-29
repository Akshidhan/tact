"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import {
  routineExerciseItemSchema,
  upsertExerciseSchema,
  upsertRoutineSchema,
  type RoutineExerciseItemInput,
  type UpsertExerciseInput,
  type UpsertRoutineInput,
} from "@/lib/validations/routine";
import type { Exercise, Routine, RoutineExercise } from "@/types/database";

export type RoutineWithExercises = Routine & {
  routine_exercises: (RoutineExercise & {
    exercises: Exercise | null;
  })[];
};

export function useRoutines(includeArchived = false) {
  return useQuery({
    queryKey: queryKeys.routines.list(includeArchived),
    queryFn: async (): Promise<Routine[]> => {
      const supabase = createClient();
      let query = supabase
        .from("routines")
        .select("*")
        .order("created_at", { ascending: false });

      if (!includeArchived) {
        query = query.eq("is_archived", false);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useRoutineWithExercises(routineId: string | null) {
  return useQuery({
    queryKey: queryKeys.routines.detail(routineId ?? "none"),
    enabled: Boolean(routineId),
    queryFn: async (): Promise<RoutineWithExercises | null> => {
      if (!routineId) return null;

      const supabase = createClient();
      const { data, error } = await supabase
        .from("routines")
        .select("*, routine_exercises(*, exercises(*))")
        .eq("id", routineId)
        .single();

      if (error) throw error;
      return {
        ...data,
        routine_exercises: [...data.routine_exercises].sort(
          (a, b) => a.sort_order - b.sort_order,
        ),
      };
    },
  });
}

export function useUpsertRoutine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      routine: UpsertRoutineInput;
      exercises?: RoutineExerciseItemInput[];
    }): Promise<Routine> => {
      const parsedRoutine = upsertRoutineSchema.parse(params.routine);
      const parsedItems = params.exercises?.map((item) =>
        routineExerciseItemSchema.parse(item),
      );

      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data: savedRoutine, error: routineError } = await supabase
        .from("routines")
        .upsert(
          {
            ...(parsedRoutine.id ? { id: parsedRoutine.id } : {}),
            user_id: user.id,
            name: parsedRoutine.name,
            description: parsedRoutine.description ?? null,
            scheduled_days: parsedRoutine.scheduled_days,
            is_archived: parsedRoutine.is_archived ?? false,
          },
          { onConflict: "id" },
        )
        .select("*")
        .single();

      if (routineError) throw routineError;

      if (parsedItems) {
        const { error: deleteError } = await supabase
          .from("routine_exercises")
          .delete()
          .eq("routine_id", savedRoutine.id);

        if (deleteError) throw deleteError;

        if (parsedItems.length > 0) {
          const { error: insertError } = await supabase
            .from("routine_exercises")
            .insert(
              parsedItems.map((item, index) => ({
                user_id: user.id,
                routine_id: savedRoutine.id,
                exercise_id: item.exercise_id,
                sort_order: item.sort_order ?? index,
                target_sets: item.target_sets,
                target_reps: item.target_reps,
                duration_sec: item.duration_sec ?? null,
              })),
            );

          if (insertError) throw insertError;
        }
      }

      return savedRoutine;
    },
    onSuccess: (routine) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.routines.detail(routine.id),
      });
    },
  });
}

export function useDeleteRoutine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (routineId: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("routines")
        .delete()
        .eq("id", routineId);

      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
    },
  });
}

export function useExercises(muscleGroup?: string) {
  return useQuery({
    queryKey: queryKeys.routines.exercises(muscleGroup),
    queryFn: async (): Promise<Exercise[]> => {
      const supabase = createClient();
      let query = supabase
        .from("exercises")
        .select("*")
        .order("name", { ascending: true });

      if (muscleGroup) {
        query = query.eq("muscle_group", muscleGroup);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useUpsertExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpsertExerciseInput): Promise<Exercise> => {
      const parsed = upsertExerciseSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("exercises")
        .upsert(
          {
            ...(parsed.id ? { id: parsed.id } : {}),
            user_id: user.id,
            user_machine_id: parsed.user_machine_id ?? null,
            name: parsed.name,
            muscle_group: parsed.muscle_group,
            notes: parsed.notes ?? null,
            photo_url: parsed.photo_url ?? null,
            timer_mode: parsed.timer_mode,
            default_rest_sec: parsed.default_rest_sec ?? null,
          },
          { onConflict: "id" },
        )
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
    },
  });
}

export function useDeleteExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (exerciseId: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("exercises")
        .delete()
        .eq("id", exerciseId);

      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.routines.all });
    },
  });
}
