import { describe, expect, it } from "vitest";
import {
  getCurrentWeekDays,
  getIsoWeekday,
  getLocalIsoDate,
  getScheduleWeeks,
  getTrialDaysRemaining,
} from "@/features/dashboard/lib/week-schedule";
import type { Routine, WorkoutSession } from "@/types/database";

const BASE_ROUTINE: Routine = {
  id: "r-push",
  user_id: "u-1",
  name: "Upper Push",
  description: null,
  scheduled_days: [1, 4],
  is_archived: false,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const BASE_SESSION: WorkoutSession = {
  id: "s-1",
  user_id: "u-1",
  routine_id: "r-push",
  session_date: "2026-12-28",
  all_checked: true,
  status: "completed",
  started_at: "2026-12-28T07:00:00Z",
  completed_at: "2026-12-28T07:50:00Z",
  notes: null,
  created_at: "2026-12-28T07:00:00Z",
  updated_at: "2026-12-28T07:50:00Z",
};

describe("week-schedule", () => {
  it("resolves local YYYY-MM-DD in user timezone without UTC drift", () => {
    const instant = new Date("2026-12-30T20:30:00Z"); // Already Dec 31 in Asia/Kolkata (+05:30)
    expect(getLocalIsoDate("UTC", instant)).toBe("2026-12-30");
    expect(getLocalIsoDate("Asia/Kolkata", instant)).toBe("2026-12-31");
  });

  it("maps ISO weekdays Mon=1 .. Sun=7", () => {
    expect(getIsoWeekday("2026-12-28")).toBe(1); // Monday
    expect(getIsoWeekday("2026-12-30")).toBe(3); // Wednesday
    expect(getIsoWeekday("2027-01-03")).toBe(7); // Sunday
  });

  it("builds Mon-Sun strip with completed, missed, planned, and rest states", () => {
    const days = getCurrentWeekDays({
      localTodayIso: "2026-12-30", // Wednesday
      workoutDays: [1, 2, 4, 5],
      routines: [BASE_ROUTINE],
      sessions: [BASE_SESSION],
    });

    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({
      shortLabel: "Mon",
      dateIso: "2026-12-28",
      isCompleted: true,
      status: "completed",
    });
    expect(days[1]).toMatchObject({
      shortLabel: "Tue",
      dateIso: "2026-12-29",
      isPlanned: true,
      isCompleted: false,
      status: "missed",
    });
    expect(days[2]).toMatchObject({
      shortLabel: "Wed",
      dateIso: "2026-12-30",
      isToday: true,
      isPlanned: false,
      status: "rest",
    });
    expect(days[3]).toMatchObject({
      shortLabel: "Thu",
      dateIso: "2026-12-31",
      isPlanned: true,
      status: "planned",
    });
    expect(days[3].assignedRoutines).toHaveLength(1);
  });

  it("requires all assigned routines on a day to be completed unless all_checked is true", () => {
    const secondRoutine: Routine = {
      ...BASE_ROUTINE,
      id: "r-core",
      name: "Core Finisher",
      scheduled_days: [1],
    };

    const partialSession: WorkoutSession = {
      ...BASE_SESSION,
      all_checked: false,
    };

    const days = getCurrentWeekDays({
      localTodayIso: "2026-12-28",
      workoutDays: [1],
      routines: [BASE_ROUTINE, secondRoutine],
      sessions: [partialSession],
    });

    expect(days[0].isCompleted).toBe(false);
    expect(days[0].status).toBe("planned");
  });

  it("computes remaining trial days accurately", () => {
    const now = new Date("2026-12-30T12:00:00Z");
    expect(
      getTrialDaysRemaining(
        { status: "trialing", trial_ends_at: "2027-01-06T12:00:00Z" },
        now,
      ),
    ).toBe(7);
    expect(
      getTrialDaysRemaining(
        { status: "trialing", trial_ends_at: "2026-12-29T12:00:00Z" },
        now,
      ),
    ).toBe(0);
    expect(
      getTrialDaysRemaining(
        { status: "active", trial_ends_at: "2027-01-06T12:00:00Z" },
        now,
      ),
    ).toBe(0);
  });

  it("builds adjacent past/future weeks with only one current week flagged", () => {
    const weeks = getScheduleWeeks({
      localTodayIso: "2027-01-02", // Saturday
      workoutDays: [1, 3, 6],
      routines: [BASE_ROUTINE],
      sessions: [BASE_SESSION],
      weeksBefore: 1,
      weeksAfter: 1,
    });

    expect(weeks).toHaveLength(3);
    expect(weeks[0].isCurrentWeek).toBe(false);
    expect(weeks[1].isCurrentWeek).toBe(true);
    expect(weeks[2].isCurrentWeek).toBe(false);
    expect(weeks[1].weekStartIso).toBe("2026-12-28");
    expect(weeks[1].weekEndIso).toBe("2027-01-03");
    expect(weeks[1].rangeLabel).toBe("Dec 28 – Jan 3");
    expect(weeks[1].days.find((d) => d.isToday)?.dateIso).toBe("2027-01-02");
  });
});
