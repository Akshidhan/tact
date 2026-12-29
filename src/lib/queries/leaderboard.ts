"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys, type LeaderboardScope } from "@/lib/queries/keys";
import { createClient } from "@/lib/supabase/client";
import type { LeaderboardEntry } from "@/types/database";

export function useLeaderboard(
  scope: LeaderboardScope = "weekly",
  limit = 50,
) {
  return useQuery({
    queryKey: queryKeys.leaderboard.board(scope, limit),
    staleTime: 1000 * 60 * 2,
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const supabase = createClient();
      const primaryColumn = scope === "weekly" ? "weekly_xp" : "xp_points";
      const secondaryColumn =
        scope === "weekly" ? "current_streak" : "longest_streak";

      const { data, error } = await supabase
        .from("leaderboard")
        .select("*")
        .order(primaryColumn, { ascending: false })
        .order(secondaryColumn, { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data;
    },
  });
}
