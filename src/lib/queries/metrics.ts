"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import {
  createBodyMetricSchema,
  type CreateBodyMetricInput,
} from "@/lib/validations/metrics";
import type { BodyMetric } from "@/types/database";

export function useBodyMetrics(limit = 90) {
  return useQuery({
    queryKey: queryKeys.metrics.list(limit),
    queryFn: async (): Promise<BodyMetric[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("body_metrics")
        .select("*")
        .order("recorded_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data;
    },
  });
}

export function useAddBodyMetric() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateBodyMetricInput): Promise<BodyMetric> => {
      const parsed = createBodyMetricSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("body_metrics")
        .insert({
          ...(parsed.id ? { id: parsed.id } : {}),
          user_id: user.id,
          height_cm: parsed.height_cm ?? null,
          weight_kg: parsed.weight_kg ?? null,
          ...(parsed.recorded_at ? { recorded_at: parsed.recorded_at } : {}),
          notes: parsed.notes ?? null,
        })
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.metrics.all });
    },
  });
}

export function useDeleteBodyMetric() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (metricId: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("body_metrics")
        .delete()
        .eq("id", metricId);

      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.metrics.all });
    },
  });
}
