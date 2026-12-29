"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import {
  upsertUserMachineSchema,
  type MachineCategory,
  type UpsertUserMachineInput,
} from "@/lib/validations/machine";
import type { Json, MachineTemplate, UserMachine } from "@/types/database";

export function useMachineTemplates(category?: MachineCategory) {
  return useQuery({
    queryKey: queryKeys.machines.templates(category),
    staleTime: 1000 * 60 * 15,
    queryFn: async (): Promise<MachineTemplate[]> => {
      const supabase = createClient();
      let query = supabase
        .from("machine_templates")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (category) {
        query = query.eq("category", category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useUserMachines() {
  return useQuery({
    queryKey: queryKeys.machines.userList(),
    queryFn: async (): Promise<UserMachine[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_machines")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}

export function useUpsertUserMachine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpsertUserMachineInput): Promise<UserMachine> => {
      const parsed = upsertUserMachineSchema.parse(input);
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Authentication required.");

      const payload = {
        ...(parsed.id ? { id: parsed.id } : {}),
        user_id: user.id,
        template_id: parsed.template_id ?? null,
        custom_name: parsed.custom_name,
        settings: parsed.settings as Json,
        notes: parsed.notes ?? null,
        photo_url: parsed.photo_url ?? null,
      };

      const { data, error } = await supabase
        .from("user_machines")
        .upsert(payload, { onConflict: "id" })
        .select("*")
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.machines.userList(),
      });
    },
  });
}

export function useDeleteUserMachine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (machineId: string): Promise<void> => {
      const supabase = createClient();
      const { error } = await supabase
        .from("user_machines")
        .delete()
        .eq("id", machineId);

      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.machines.userList(),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.routines.all,
      });
    },
  });
}
