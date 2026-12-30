"use client";

import { Award, Flame, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getForgeTier } from "@/lib/validations/profile";
import type { UserProgress } from "@/types/database";

export function ForgeProgressCard({
  progress,
}: {
  progress: UserProgress | null | undefined;
}) {
  const xp = progress?.xp_points ?? 0;
  const weeklyXp = progress?.weekly_xp ?? 0;
  const currentStreak = progress?.current_streak ?? 0;
  const longestStreak = progress?.longest_streak ?? 0;
  const tier = getForgeTier(xp);

  const progressPct =
    tier.nextXp === null
      ? 100
      : Math.min(
          100,
          Math.round(((xp - tier.minXp) / (tier.nextXp - tier.minXp)) * 100),
        );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-forge/15 text-forge">
              <Flame className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                The Forge
              </h2>
              <p className="text-xs text-muted-foreground">
                Rank {tier.level} · {tier.name}
              </p>
            </div>
          </div>

          <Badge variant="forge" className="tabular-nums">
            <Zap className="size-3" aria-hidden="true" />
            {xp.toLocaleString()} XP
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-border/80 bg-background/50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Streak
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {currentStreak}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                d
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-border/80 bg-background/50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Best
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {longestStreak}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                d
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-border/80 bg-background/50 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Week XP
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-forge">
              +{weeklyXp}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Award className="size-3.5 text-forge" aria-hidden="true" />
              {tier.name}
            </span>
            <span className="tabular-nums">
              {tier.nextXp === null
                ? "Max rank reached"
                : `${(tier.nextXp - xp).toLocaleString()} XP to next rank`}
            </span>
          </div>
          <Progress
            value={progressPct}
            aria-label={`Forge rank progress: ${progressPct}%`}
          />
        </div>
      </CardContent>
    </Card>
  );
}
