import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WeeklyScheduleStrip } from "@/features/dashboard/components/weekly-schedule-strip";
import { getScheduleWeeks } from "@/features/dashboard/lib/week-schedule";

describe("WeeklyScheduleStrip", () => {
  it("frames the current week separately and marks today without day-switching buttons", () => {
    const weeks = getScheduleWeeks({
      localTodayIso: "2027-01-02",
      workoutDays: [1, 3, 6],
      routines: [],
      sessions: [],
      weeksBefore: 1,
      weeksAfter: 1,
    });

    const { container } = render(<WeeklyScheduleStrip weeks={weeks} />);

    const currentGroup = container.querySelector('[data-week-group="current"]');
    const adjacentGroups = container.querySelectorAll(
      '[data-week-group="adjacent"]',
    );
    const todayTile = container.querySelector('[data-today="true"]');

    expect(currentGroup).not.toBeNull();
    expect(adjacentGroups).toHaveLength(2);
    expect(todayTile).not.toBeNull();
    expect(todayTile?.getAttribute("aria-current")).toBe("date");
    expect(screen.getByText("Current week")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Monday/i })).toBeNull();
  });
});
