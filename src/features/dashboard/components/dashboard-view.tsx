"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DailyQuoteCard } from "@/features/dashboard/components/daily-quote-card";
import { DayDetailCard } from "@/features/dashboard/components/day-detail-card";
import { ForgeProgressCard } from "@/features/dashboard/components/forge-progress-card";
import { WeeklyScheduleStrip } from "@/features/dashboard/components/weekly-schedule-strip";
import {
  getCurrentWeekDays,
  getLocalIsoDate,
} from "@/features/dashboard/lib/week-schedule";
import { useDailyQuote, useNotificationPrefs } from "@/lib/queries/notifications";
import {
  useProfile,
  useSubscription,
  useUserProgress,
} from "@/lib/queries/profile";
import { useRoutines } from "@/lib/queries/routines";
import { useWorkoutSessions } from "@/lib/queries/workouts";
import { isSubscriptionActive } from "@/lib/validations/profile";

export function DashboardView() {
  const { data: profile, isPending: profilePending } = useProfile();
  const { data: subscription } = useSubscription();
  const { data: progress } = useUserProgress();
  const { data: routines = [] } = useRoutines();
  const { data: sessions = [] } = useWorkoutSessions(21);
  const { data: notificationPrefs } = useNotificationPrefs();

  const timezone = profile?.timezone || "UTC";
  const localTodayIso = useMemo(
    () => getLocalIsoDate(timezone),
    [timezone],
  );
  const { data: dailyQuote } = useDailyQuote(localTodayIso);

  const weekDays = useMemo(
    () =>
      getCurrentWeekDays({
        localTodayIso,
        workoutDays: profile?.workout_days ?? [],
        routines,
        sessions,
      }),
    [localTodayIso, profile?.workout_days, routines, sessions],
  );

  const [selectedDateIso, setSelectedDateIso] = useState<string | null>(null);
  const activeDateIso =
    selectedDateIso && weekDays.some((day) => day.dateIso === selectedDateIso)
      ? selectedDateIso
      : localTodayIso;
  const selectedDay =
    weekDays.find((day) => day.dateIso === activeDateIso) ?? weekDays[0];

  const canWrite = subscription ? isSubscriptionActive(subscription) : true;
  const showQuotes = notificationPrefs?.quotes_enabled !== false;

  if (profilePending) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Dashboard
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight">
            {profile?.display_name
              ? `Ready, ${profile.display_name}`
              : "Ready to train"}
          </h1>
        </div>
      </div>

      {!canWrite ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Your trial has ended. You have full read-only access to your history
            — renew your plan to log new workouts.
          </p>
        </div>
      ) : null}

      {profile && profile.workout_days.length === 0 ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-forge/35 bg-forge/10 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm">
            <CalendarPlus className="size-4 shrink-0 text-forge" aria-hidden="true" />
            <span>Pick your weekly workout days to track ticks &amp; streaks.</span>
          </div>
          <Button asChild variant="forge" size="sm">
            <Link href="/onboarding">Set days</Link>
          </Button>
        </div>
      ) : null}

      <WeeklyScheduleStrip
        days={weekDays}
        selectedDateIso={activeDateIso}
        onSelectDate={setSelectedDateIso}
      />

      {selectedDay ? (
        <DayDetailCard day={selectedDay} canWrite={canWrite} />
      ) : null}

      <ForgeProgressCard progress={progress} />

      {showQuotes ? <DailyQuoteCard quote={dailyQuote} /> : null}
    </div>
  );
}
