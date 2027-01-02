"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Dumbbell, Moon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import type { WeekDaySummary } from "@/features/dashboard/lib/week-schedule";

export function DayDetailCard({
  day,
  canWrite,
}: {
  day: WeekDaySummary;
  canWrite: boolean;
}) {
  const dayHeading = `${day.isToday ? "Today · " : ""}${day.shortLabel}, ${day.monthShort} ${day.dayNumber}`;

  const statusBadge =
    day.status === "completed" ? (
      <Badge variant="success">Completed</Badge>
    ) : day.status === "planned" ? (
      <Badge variant="forge">Training day</Badge>
    ) : day.status === "missed" ? (
      <Badge variant="secondary">Missed</Badge>
    ) : (
      <Badge variant="outline">Rest day</Badge>
    );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight">
            {dayHeading}
          </h2>
          {statusBadge}
        </div>
        <CardDescription>
          {day.isCompleted
            ? "All scheduled work for this day is checked off."
            : day.isPlanned
              ? "Complete your assigned workouts to lock in today's checkmark and XP."
              : "Scheduled recovery day. Rest days never break your Forge streak."}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {day.assignedRoutines.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {day.assignedRoutines.map((routine) => {
              const isDone = day.completedSessions.some(
                (session) => session.routine_id === routine.id,
              );

              return (
                <li key={routine.id}>
                  <Link
                    href={`/routines/${routine.id}`}
                    className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-border/80 bg-background/50 px-3.5 py-2.5 transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-snappy)] hover:border-forge/50 hover:bg-card active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isDone ? (
                        <CheckCircle2
                          className="size-4 shrink-0 text-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <Dumbbell
                          className="size-4 shrink-0 text-forge"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {routine.name}
                        </p>
                        {routine.description ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {routine.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <Badge variant={isDone ? "success" : "secondary"}>
                      {isDone ? "Done" : "Planned"}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : day.isPlanned ? (
          <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border px-4 py-4">
            <p className="text-sm text-muted-foreground">
              No routine assigned to {day.fullLabel} yet. Create your routines
              and machine configs to start logging one-handed.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                asChild
                variant="forge"
                size="sm"
                disabled={!canWrite}
              >
                <Link href="/routines">
                  <span>Set up routines</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/machines">Configure machines</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3.5 py-3 text-sm text-muted-foreground">
            <Moon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>Hydrate, recover, and come back ready for your next lift.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
