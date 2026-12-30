import type { Routine, Subscription, WorkoutSession } from "@/types/database";

const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const FULL_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export type WeekDayStatus = "completed" | "planned" | "missed" | "rest";

export type WeekDaySummary = {
  isoDay: number; // 1 = Mon .. 7 = Sun
  shortLabel: string;
  fullLabel: string;
  dateIso: string; // YYYY-MM-DD
  dayNumber: number;
  monthShort: string;
  isToday: boolean;
  isPast: boolean;
  isPlanned: boolean;
  isCompleted: boolean;
  status: WeekDayStatus;
  assignedRoutines: Routine[];
  completedSessions: WorkoutSession[];
};

/**
 * Formats a Date into YYYY-MM-DD in the user's IANA timezone without UTC drift.
 */
export function getLocalIsoDate(
  timezone = "UTC",
  now: Date = new Date(),
): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  }
}

export function parseIsoDateUtc(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getIsoWeekday(isoDate: string): number {
  const day = parseIsoDateUtc(isoDate).getUTCDay();
  return day === 0 ? 7 : day;
}

/**
 * Builds the Mon–Sun weekly schedule model with automatic FR-1.2 day checkmarks.
 */
export function getCurrentWeekDays(params: {
  localTodayIso: string;
  workoutDays: readonly number[];
  routines: readonly Routine[];
  sessions: readonly WorkoutSession[];
}): WeekDaySummary[] {
  const { localTodayIso, workoutDays, routines, sessions } = params;
  const activeRoutines = routines.filter((routine) => !routine.is_archived);
  const todayUtc = parseIsoDateUtc(localTodayIso);
  const todayIsoWeekday = getIsoWeekday(localTodayIso);

  const mondayUtc = new Date(todayUtc.getTime());
  mondayUtc.setUTCDate(todayUtc.getUTCDate() - (todayIsoWeekday - 1));

  return Array.from({ length: 7 }, (_, index) => {
    const isoDay = index + 1;
    const current = new Date(mondayUtc.getTime());
    current.setUTCDate(mondayUtc.getUTCDate() + index);

    const dateIso = formatIsoDateUtc(current);
    const isToday = dateIso === localTodayIso;
    const isPast = dateIso < localTodayIso;

    const assignedRoutines = activeRoutines.filter((routine) =>
      routine.scheduled_days.includes(isoDay),
    );
    const isPlanned =
      workoutDays.includes(isoDay) || assignedRoutines.length > 0;

    const completedSessions = sessions.filter(
      (session) =>
        session.session_date === dateIso && session.status === "completed",
    );

    const hasExplicitAllChecked = completedSessions.some(
      (session) => session.all_checked,
    );

    let isCompleted = false;
    if (assignedRoutines.length > 0) {
      const completedRoutineIds = new Set(
        completedSessions
          .map((session) => session.routine_id)
          .filter((id): id is string => Boolean(id)),
      );
      isCompleted =
        hasExplicitAllChecked ||
        assignedRoutines.every((routine) =>
          completedRoutineIds.has(routine.id),
        );
    } else {
      isCompleted = completedSessions.length > 0;
    }

    let status: WeekDayStatus = "rest";
    if (isCompleted) {
      status = "completed";
    } else if (isPlanned && isPast) {
      status = "missed";
    } else if (isPlanned) {
      status = "planned";
    }

    return {
      isoDay,
      shortLabel: SHORT_DAYS[index],
      fullLabel: FULL_DAYS[index],
      dateIso,
      dayNumber: current.getUTCDate(),
      monthShort: SHORT_MONTHS[current.getUTCMonth()],
      isToday,
      isPast,
      isPlanned,
      isCompleted,
      status,
      assignedRoutines,
      completedSessions,
    };
  });
}

export function getTrialDaysRemaining(
  subscription: Pick<Subscription, "status" | "trial_ends_at"> | null | undefined,
  now: Date = new Date(),
): number {
  if (!subscription || subscription.status !== "trialing") {
    return 0;
  }

  const remainingMs =
    new Date(subscription.trial_ends_at).getTime() - now.getTime();
  if (remainingMs <= 0) {
    return 0;
  }

  return Math.ceil(remainingMs / 86_400_000);
}
