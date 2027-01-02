"use client";

import { useMemo, useState } from "react";
import { Check, Plus, Search, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { formatTimerModeLabel } from "@/features/routines/lib/routine-helpers";
import { cn } from "@/lib/utils";
import type { Exercise, UserMachine } from "@/types/database";

export function ExercisePickerDialog({
  open,
  onClose,
  exercises,
  machines,
  attachedIds,
  onPickExercise,
  onCreateNew,
}: {
  open: boolean;
  onClose: () => void;
  exercises: readonly Exercise[];
  machines: readonly UserMachine[];
  attachedIds: ReadonlySet<string>;
  onPickExercise: (exercise: Exercise) => void;
  onCreateNew: () => void;
}) {
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string>("all");

  const machineMap = useMemo(
    () => new Map(machines.map((machine) => [machine.id, machine])),
    [machines],
  );

  const muscleGroups = useMemo(() => {
    const unique = Array.from(
      new Set(exercises.map((item) => item.muscle_group)),
    ).sort();
    return ["all", ...unique];
  }, [exercises]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return exercises.filter((exercise) => {
      if (muscleFilter !== "all" && exercise.muscle_group !== muscleFilter) {
        return false;
      }
      if (!query) return true;
      const machine = exercise.user_machine_id
        ? machineMap.get(exercise.user_machine_id)
        : null;
      return (
        exercise.name.toLowerCase().includes(query) ||
        exercise.muscle_group.toLowerCase().includes(query) ||
        (machine?.custom_name.toLowerCase().includes(query) ?? false)
      );
    });
  }, [exercises, machineMap, muscleFilter, search]);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Add exercise to routine"
      description="Pick from your exercise library or create a new exercise on the spot."
    >
      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercises or linked machines..."
            aria-label="Search exercise library"
            className="pl-10"
          />
        </div>

        {muscleGroups.length > 2 ? (
          <div
            data-no-page-swipe="true"
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
          >
            {muscleGroups.map((group) => {
              const selected = muscleFilter === group;
              return (
                <button
                  key={group}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setMuscleFilter(group)}
                  className={cn(
                    "min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    selected
                      ? "border-forge bg-forge/15 text-forge"
                      : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {group === "all" ? "All" : group}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          {filtered.map((exercise) => {
            const isAdded = attachedIds.has(exercise.id);
            const machine = exercise.user_machine_id
              ? machineMap.get(exercise.user_machine_id)
              : null;

            return (
              <button
                key={exercise.id}
                type="button"
                onClick={() => {
                  onPickExercise(exercise);
                  onClose();
                }}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-3 text-left transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-snappy)] hover:border-forge/50 hover:bg-card active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {exercise.name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{exercise.muscle_group}</Badge>
                    {machine ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {machine.custom_name}
                      </span>
                    ) : null}
                    {exercise.timer_mode !== "none" ? (
                      <span className="inline-flex items-center gap-1 text-xs text-forge">
                        <Timer className="size-3" aria-hidden="true" />
                        {formatTimerModeLabel(exercise.timer_mode)}
                      </span>
                    ) : null}
                  </div>
                </div>

                {isAdded ? (
                  <Badge variant="success" className="shrink-0">
                    <Check className="size-3" aria-hidden="true" />
                    In routine
                  </Badge>
                ) : (
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}

          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
              {exercises.length === 0
                ? "Your exercise library is empty. Create your first exercise below."
                : `No exercises match "${search}".`}
            </p>
          ) : null}
        </div>

        <div className="border-t border-border/80 pt-3">
          <Button
            type="button"
            variant="forge"
            className="w-full"
            onClick={() => {
              onClose();
              onCreateNew();
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            Create new exercise
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
