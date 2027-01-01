"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, LocateFixed } from "lucide-react";
import type { ScheduleWeek } from "@/features/dashboard/lib/week-schedule";
import { cn } from "@/lib/utils";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function WeeklyScheduleStrip({ weeks }: { weeks: ScheduleWeek[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const todayRef = useRef<HTMLDivElement | null>(null);
  const hasCenteredRef = useRef(false);
  const [isTodayCentered, setIsTodayCentered] = useState(true);

  const currentWeek =
    weeks.find((week) => week.isCurrentWeek) ?? weeks[0] ?? null;
  const completedCount =
    currentWeek?.days.filter((day) => day.isCompleted).length ?? 0;
  const plannedCount =
    currentWeek?.days.filter((day) => day.isPlanned).length ?? 0;

  const updateCenteredState = useCallback(() => {
    const track = trackRef.current;
    const todayEl = todayRef.current;
    if (!track || !todayEl) return;

    const trackRect = track.getBoundingClientRect();
    const todayRect = todayEl.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;
    const todayCenter = todayRect.left + todayRect.width / 2;

    setIsTodayCentered(Math.abs(todayCenter - trackCenter) <= 28);
  }, []);

  const centerOnToday = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const track = trackRef.current;
      const todayEl = todayRef.current;
      if (!track || !todayEl) return;

      const trackRect = track.getBoundingClientRect();
      const todayRect = todayEl.getBoundingClientRect();
      const delta =
        todayRect.left +
        todayRect.width / 2 -
        (trackRect.left + trackRect.width / 2);

      const resolvedBehavior = prefersReducedMotion() ? "auto" : behavior;
      if (typeof track.scrollTo === "function") {
        track.scrollTo({
          left: track.scrollLeft + delta,
          behavior: resolvedBehavior,
        });
      } else {
        track.scrollLeft += delta;
      }
      setIsTodayCentered(true);
    },
    [],
  );

  useLayoutEffect(() => {
    if (hasCenteredRef.current) return;
    const track = trackRef.current;
    const todayEl = todayRef.current;
    if (!track || !todayEl) return;

    hasCenteredRef.current = true;
    const trackRect = track.getBoundingClientRect();
    const todayRect = todayEl.getBoundingClientRect();
    const delta =
      todayRect.left +
      todayRect.width / 2 -
      (trackRect.left + trackRect.width / 2);
    track.scrollLeft += delta;
    updateCenteredState();
  }, [updateCenteredState, weeks]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        updateCenteredState();
      });
    };

    track.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [updateCenteredState]);

  return (
    <section
      aria-labelledby="weekly-schedule-heading"
      aria-roledescription="carousel"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2
            id="weekly-schedule-heading"
            className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
          >
            This week
          </h2>
          {currentWeek ? (
            <span className="text-xs font-medium text-muted-foreground/80">
              {currentWeek.rangeLabel}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {!isTodayCentered ? (
            <button
              type="button"
              onClick={() => centerOnToday("smooth")}
              className="inline-flex min-h-7 items-center gap-1 rounded-full border border-forge/40 bg-forge/12 px-2.5 text-[11px] font-semibold text-forge transition-[transform,background-color] duration-150 ease-[var(--ease-snappy)] hover:bg-forge/20 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <LocateFixed className="size-3" aria-hidden="true" />
              Today
            </button>
          ) : null}
          <p className="text-xs font-medium tabular-nums text-muted-foreground">
            {completedCount} / {Math.max(plannedCount, completedCount)} checked
          </p>
        </div>
      </div>

      <div className="relative -mx-4">
        <div
          ref={trackRef}
          data-no-page-swipe="true"
          tabIndex={0}
          role="group"
          aria-label="Slidable weekly calendar strip centered on today"
          className="no-scrollbar flex snap-x snap-proximity items-stretch gap-3 overflow-x-auto overscroll-x-contain px-[calc(50%-28px)] py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ touchAction: "pan-x" }}
        >
          {weeks.map((week) => (
            <div
              key={week.weekStartIso}
              data-week-group={week.isCurrentWeek ? "current" : "adjacent"}
              aria-label={
                week.isCurrentWeek
                  ? `Current week, ${week.rangeLabel}`
                  : `Week of ${week.rangeLabel}`
              }
              className={cn(
                "flex shrink-0 flex-col gap-1.5 rounded-2xl border p-1.5 transition-colors duration-200",
                week.isCurrentWeek
                  ? "border-forge/60 bg-forge/[0.05] shadow-[0_0_0_1px_color-mix(in_oklch,var(--color-forge)_22%,transparent)]"
                  : "border-border/55 bg-card/25 opacity-80",
              )}
            >
              <div className="flex items-center justify-between px-1.5">
                <span
                  className={cn(
                    "text-[10px] font-semibold uppercase tracking-wider",
                    week.isCurrentWeek
                      ? "text-forge"
                      : "text-muted-foreground/75",
                  )}
                >
                  {week.isCurrentWeek ? "Current week" : week.rangeLabel}
                </span>
              </div>

              <div className="flex items-stretch gap-1.5">
                {week.days.map((day) => (
                  <div
                    key={day.dateIso}
                    ref={day.isToday ? todayRef : undefined}
                    data-today={day.isToday ? "true" : undefined}
                    aria-current={day.isToday ? "date" : undefined}
                    aria-label={`${day.isToday ? "Today, " : ""}${day.fullLabel} ${day.monthShort} ${day.dayNumber}, ${day.status}`}
                    className={cn(
                      "flex min-h-[70px] w-[52px] shrink-0 snap-center flex-col items-center justify-between rounded-xl border px-1 py-2 select-none transition-[background-color,border-color,transform] duration-150",
                      day.isToday
                        ? "border-forge bg-card shadow-xs ring-1 ring-forge/60"
                        : "border-border/75 bg-card/55",
                      day.isCompleted &&
                        !day.isToday &&
                        "border-success/40 bg-success/10",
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

                    <span
                      className={cn(
                        "text-sm font-semibold tabular-nums",
                        day.isToday ? "text-foreground" : "text-foreground/90",
                      )}
                    >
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
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
