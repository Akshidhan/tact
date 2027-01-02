import { ISO_WEEKDAYS } from "@/features/onboarding/components/weekday-picker";
import type { TimerMode } from "@/lib/validations/routine";

export const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Legs",
  "Shoulders",
  "Arms",
  "Core",
  "Cardio",
  "Full Body",
  "Other",
] as const;

export const TIMER_MODE_OPTIONS: readonly {
  value: TimerMode;
  label: string;
  hint: string;
}[] = [
  { value: "none", label: "Reps only", hint: "Standard weight & reps logging" },
  {
    value: "countdown",
    label: "Countdown",
    hint: "Optional target duration timer (e.g. Plank)",
  },
  {
    value: "stopwatch",
    label: "Stopwatch",
    hint: "Optional count-up timer (e.g. Incline Walk)",
  },
];

export function formatTimerModeLabel(mode: TimerMode | string): string {
  if (mode === "countdown") return "Countdown";
  if (mode === "stopwatch") return "Stopwatch";
  return "Reps only";
}

export function formatScheduledDays(days: readonly number[]): string {
  if (days.length === 0) return "Unscheduled";
  const labelMap = new Map<number, string>(
    ISO_WEEKDAYS.map((day) => [day.value, day.short]),
  );
  return [...days]
    .sort((a, b) => a - b)
    .map((day) => labelMap.get(day))
    .filter((label): label is string => Boolean(label))
    .join(" · ");
}

export function formatDurationCompact(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins}m` : `${mins}m ${rem}s`;
}

export function moveItem<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
