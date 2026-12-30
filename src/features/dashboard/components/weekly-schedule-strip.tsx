"use client";

import { Check } from "lucide-react";
import type { WeekDaySummary } from "@/features/dashboard/lib/week-schedule";
import { cn } from "@/lib/utils";

export function WeeklyScheduleStrip({
  days,
  selectedDateIso,
  onSelectDate,
}: {
  days: WeekDaySummary[];
  selectedDateIso: string;
  onSelectDate: (dateIso: string) => void;
}) {
  const completedCount = days.filter((day) => day.isCompleted).length;
  const plannedCount = days.filter((day) => day.isPlanned).length;

  return (
    <section aria-labelledby="weekly-schedule-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="weekly-schedule-heading"
          className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
        >
          This week
        </h2>
        <p className="text-xs font-medium tabular-nums text-muted-foreground">
          {completedCount} / {Math.max(plannedCount, completedCount)} checked
        </p>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day) => {
          const isSelected = day.dateIso === selectedDateIso;

          return (
            <button
              key={day.dateIso}
              type="button"
              onClick={() => onSelectDate(day.dateIso)}
              aria-pressed={isSelected}
              aria-label={`${day.fullLabel} ${day.monthShort} ${day.dayNumber}, ${day.status}`}
              className={cn(
                "flex min-h-[70px] flex-col items-center justify-between rounded-xl border px-1 py-2 transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                isSelected
                  ? "border-forge bg-card shadow-xs ring-1 ring-forge/60"
                  : "border-border/80 bg-card/50 hover:border-foreground/20",
                day.isCompleted && !isSelected && "border-success/35 bg-success/8",
              )}
            >
              <span
                className={cn(
                  "text-[11px] font-medium",
                  day.isToday ? "text-forge" : "text-muted-foreground",
                )}
              >
                {day.shortLabel}
              </span>

              <span className="text-sm font-semibold tabular-nums text-foreground">
                {day.dayNumber}
              </span>

              <span className="flex h-4 items-center justify-center">
                {day.isCompleted ? (
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-success text-success-foreground">
                    <Check className="size-3 stroke-[3]" aria-hidden="true" />
                  </span>
                ) : day.status === "planned" ? (
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      day.isToday ? "bg-forge" : "bg-forge/65",
                    )}
                    aria-hidden="true"
                  />
                ) : day.status === "missed" ? (
                  <span
                    className="size-2 rounded-full border border-muted-foreground/60"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="h-0.5 w-2.5 rounded-full bg-muted-foreground/25"
                    aria-hidden="true"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
