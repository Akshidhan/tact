"use client";

import { cn } from "@/lib/utils";

export const ISO_WEEKDAYS = [
  { value: 1, short: "Mon", full: "Monday" },
  { value: 2, short: "Tue", full: "Tuesday" },
  { value: 3, short: "Wed", full: "Wednesday" },
  { value: 4, short: "Thu", full: "Thursday" },
  { value: 5, short: "Fri", full: "Friday" },
  { value: 6, short: "Sat", full: "Saturday" },
  { value: 7, short: "Sun", full: "Sunday" },
] as const;

const PRESETS = [
  { label: "3-Day (M/W/F)", days: [1, 3, 5] },
  { label: "4-Day (M/T/Th/F)", days: [1, 2, 4, 5] },
  { label: "5-Day (M–F)", days: [1, 2, 3, 4, 5] },
] as const;

export function WeekdayPicker({
  value,
  onChange,
  legend = "Planned workout days",
  showPresets = true,
  idPrefix = "weekday",
}: {
  value: number[];
  onChange: (days: number[]) => void;
  legend?: string;
  showPresets?: boolean;
  idPrefix?: string;
}) {
  function toggleDay(day: number) {
    const exists = value.includes(day);
    const next = exists
      ? value.filter((item) => item !== day)
      : [...value, day].sort((a, b) => a - b);
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium text-foreground">{legend}</legend>

      {showPresets ? (
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => {
            const isActive =
              preset.days.length === value.length &&
              preset.days.every((day, index) => value[index] === day);

            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange([...preset.days])}
                className={cn(
                  "min-h-9 rounded-full border px-3 text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActive
                    ? "border-forge/50 bg-forge/15 text-forge"
                    : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="grid grid-cols-7 gap-1.5">
        {ISO_WEEKDAYS.map((day) => {
          const checked = value.includes(day.value);
          const inputId = `${idPrefix}-${day.value}`;

          return (
            <label
              key={day.value}
              htmlFor={inputId}
              className={cn(
                "flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.95] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                checked
                  ? "border-forge bg-forge text-forge-foreground shadow-xs"
                  : "border-border bg-background/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground",
              )}
            >
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={() => toggleDay(day.value)}
                className="sr-only"
                aria-label={day.full}
              />
              <span>{day.short}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
