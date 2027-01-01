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

export type ScheduleWeek = {
  weekStartIso: string;
  weekEndIso: string;
  rangeLabel: string;
  isCurrentWeek: boolean;
  days: WeekDaySummary[];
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

function buildWeekDaysFromMonday(params: {
  mondayUtc: Date;
  localTodayIso: string;
  workoutDays: readonly number[];
  activeRoutines: readonly Routine[];
  sessions: readonly WorkoutSession[];
}): WeekDaySummary[] {
  const { mondayUtc, localTodayIso, workoutDays, activeRoutines, sessions } =
    params;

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

function getMondayForIsoDate(isoDate: string): Date {
  const dateUtc = parseIsoDateUtc(isoDate);
  const isoWeekday = getIsoWeekday(isoDate);
  const mondayUtc = new Date(dateUtc.getTime());
  mondayUtc.setUTCDate(dateUtc.getUTCDate() - (isoWeekday - 1));
  return mondayUtc;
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
  const mondayUtc = getMondayForIsoDate(localTodayIso);

  return buildWeekDaysFromMonday({
    mondayUtc,
    localTodayIso,
    workoutDays,
    activeRoutines,
    sessions,
  });
}

/**
 * Builds a multi-week Mon–Sun range centered on the current week so users
 * can slide horizontally across weeks while keeping the current week framed.
 */
export function getScheduleWeeks(params: {
  localTodayIso: string;
  workoutDays: readonly number[];
  routines: readonly Routine[];
  sessions: readonly WorkoutSession[];
  weeksBefore?: number;
  weeksAfter?: number;
}): ScheduleWeek[] {
  const {
    localTodayIso,
    workoutDays,
    routines,
    sessions,
    weeksBefore = 2,
    weeksAfter = 2,
  } = params;
  const activeRoutines = routines.filter((routine) => !routine.is_archived);
  const currentMondayUtc = getMondayForIsoDate(localTodayIso);
  const weeks: ScheduleWeek[] = [];

  for (let offset = -weeksBefore; offset <= weeksAfter; offset += 1) {
    const mondayUtc = new Date(currentMondayUtc.getTime());
    mondayUtc.setUTCDate(currentMondayUtc.getUTCDate() + offset * 7);

    const days = buildWeekDaysFromMonday({
      mondayUtc,
      localTodayIso,
      workoutDays,
      activeRoutines,
      sessions,
    });
    const first = days[0];
    const last = days[days.length - 1];
    const rangeLabel =
      first.monthShort === last.monthShort
        ? `${first.monthShort} ${first.dayNumber} – ${last.dayNumber}`
        : `${first.monthShort} ${first.dayNumber} – ${last.monthShort} ${last.dayNumber}`;

    weeks.push({
      weekStartIso: first.dateIso,
      weekEndIso: last.dateIso,
      rangeLabel,
      isCurrentWeek: offset === 0,
      days,
    });
  }

  return weeks;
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
