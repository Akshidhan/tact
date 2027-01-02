import { describe, expect, it } from "vitest";
import {
  formatDurationCompact,
  formatScheduledDays,
  formatTimerModeLabel,
  moveItem,
} from "@/features/routines/lib/routine-helpers";

describe("routine-helpers", () => {
  it("formats ISO scheduled days in sorted short labels", () => {
    expect(formatScheduledDays([4, 1, 6])).toBe("Mon · Thu · Sat");
    expect(formatScheduledDays([])).toBe("Unscheduled");
  });

  it("formats durations and timer labels cleanly", () => {
    expect(formatDurationCompact(45)).toBe("45s");
    expect(formatDurationCompact(90)).toBe("1m 30s");
    expect(formatDurationCompact(120)).toBe("2m");
    expect(formatTimerModeLabel("countdown")).toBe("Countdown");
    expect(formatTimerModeLabel("stopwatch")).toBe("Stopwatch");
    expect(formatTimerModeLabel("none")).toBe("Reps only");
  });

  it("reorders items immutably and guards out-of-range moves", () => {
    const original = ["a", "b", "c"];
    expect(moveItem(original, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(original, 2, 0)).toEqual(["c", "a", "b"]);
    expect(moveItem(original, 0, -1)).toEqual(["a", "b", "c"]);
    expect(original).toEqual(["a", "b", "c"]);
  });
});
