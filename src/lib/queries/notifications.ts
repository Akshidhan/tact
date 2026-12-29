"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import {
  updateNotificationPrefsSchema,
  type UpdateNotificationPrefsInput,
} from "@/lib/validations/profile";
import type { DailyQuote, NotificationPrefs } from "@/types/database";

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useNotificationPrefs() {
  return useQuery({
    queryKey: queryKeys.notifications.prefs(),
    queryFn: async (): Promise<NotificationPrefs | null> => {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return null;

      const { data, error } = await supabase
        .from("notification_prefs")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateNotificationPrefs() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: UpdateNotificationPrefsInput,
    ): Promise<NotificationPrefs> => {
      const parsed = updateNotificationPrefsSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("notification_prefs")
        .update({
          ...parsed,
          ...(parsed.fcm_token !== undefined
            ? { fcm_token_updated_at: new Date().toISOString() }
            : {}),
        })
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (prefs) => {
      queryClient.setQueryData(queryKeys.notifications.prefs(), prefs);
    },
  });
}

export function useDailyQuote(dateKey: string = getUtcDateKey()) {
  return useQuery({
    queryKey: queryKeys.notifications.dailyQuote(dateKey),
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<DailyQuote | null> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("daily_quotes")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: true });

      if (error) throw error;
      if (!data || data.length === 0) return null;

      // Deterministic daily selection without extra RPC roundtrips
      let hash = 0;
      for (let i = 0; i < dateKey.length; i += 1) {
        hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
      }
      return data[hash % data.length] ?? null;
    },
  });
}
