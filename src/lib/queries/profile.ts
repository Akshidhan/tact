"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from "@/lib/validations/profile";
import type {
  Subscription,
  UserProfile,
  UserProgress,
} from "@/types/database";

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile.me(),
    queryFn: async (): Promise<UserProfile | null> => {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return null;

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProfileInput): Promise<UserProfile> => {
      const parsed = updateProfileSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("users")
        .update(parsed)
        .eq("id", user.id)
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.profile.me(), profile);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.profile.progress(),
      });
    },
  });
}

export function useSubscription() {
  return useQuery({
    queryKey: queryKeys.profile.subscription(),
    queryFn: async (): Promise<Subscription | null> => {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return null;

      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

export function useUserProgress() {
  return useQuery({
    queryKey: queryKeys.profile.progress(),
    queryFn: async (): Promise<UserProgress | null> => {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return null;

      const { data, error } = await supabase
        .from("user_progress")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

export function useToggleLeaderboardOpt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (leaderboardOpt: boolean): Promise<UserProgress> => {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const { data, error } = await supabase
        .from("user_progress")
        .update({ leaderboard_opt: leaderboardOpt })
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onMutate: async (leaderboardOpt) => {
      const key = queryKeys.profile.progress();
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<UserProgress | null>(key);
      if (previous) {
        queryClient.setQueryData<UserProgress>(key, {
          ...previous,
          leaderboard_opt: leaderboardOpt,
        });
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKeys.profile.progress(), context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.profile.progress(),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.leaderboard.all,
      });
    },
  });
}
