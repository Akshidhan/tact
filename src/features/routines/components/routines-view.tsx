"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock,
  Dumbbell,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { RoutinesSkeleton } from "@/components/layout/page-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/modal-dialog";
import { extractMachineSettingChips } from "@/features/machines/lib/machine-settings";
import { ExerciseEditorDialog } from "@/features/routines/components/exercise-editor-dialog";
import {
  formatDurationCompact,
  formatScheduledDays,
  formatTimerModeLabel,
} from "@/features/routines/lib/routine-helpers";
import { useMachineTemplates, useUserMachines } from "@/lib/queries/machines";
import { useProfile, useSubscription } from "@/lib/queries/profile";
import {
  useDeleteExercise,
  useDeleteRoutine,
  useExercises,
  useRoutines,
  useUpsertRoutine,
} from "@/lib/queries/routines";
import { cn } from "@/lib/utils";
import { isSubscriptionActive } from "@/lib/validations/profile";
import type { Exercise, Routine } from "@/types/database";

type WorkspaceTab = "routines" | "exercises";

export function RoutinesView() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("routines");
  const [showArchived, setShowArchived] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("all");

  const [exerciseDialog, setExerciseDialog] = useState<{
    open: boolean;
    existing?: Exercise | null;
  }>({ open: false });
  const [deleteRoutineTarget, setDeleteRoutineTarget] =
    useState<Routine | null>(null);
  const [deleteExerciseTarget, setDeleteExerciseTarget] =
    useState<Exercise | null>(null);

  const { data: routines = [], isPending: routinesPending } =
    useRoutines(true);
  const { data: exercises = [], isPending: exercisesPending } = useExercises();
  const { data: machines = [] } = useUserMachines();
  const { data: templates = [] } = useMachineTemplates();
  const { data: profile } = useProfile();
  const { data: subscription } = useSubscription();

  const upsertRoutineMutation = useUpsertRoutine();
  const deleteRoutineMutation = useDeleteRoutine();
  const deleteExerciseMutation = useDeleteExercise();

  const canWrite = subscription ? isSubscriptionActive(subscription) : true;
  const globalRestSec = profile?.default_rest ?? 90;

  const machineMap = useMemo(
    () => new Map(machines.map((m) => [m.id, m])),
    [machines],
  );
  const templateMap = useMemo(
    () => new Map(templates.map((t) => [t.id, t])),
    [templates],
  );

  const activeRoutines = useMemo(
    () => routines.filter((r) => !r.is_archived),
    [routines],
  );
  const archivedRoutines = useMemo(
    () => routines.filter((r) => r.is_archived),
    [routines],
  );
  const visibleRoutines = showArchived ? archivedRoutines : activeRoutines;

  const muscleGroups = useMemo(() => {
    const groups = Array.from(
      new Set(exercises.map((item) => item.muscle_group)),
    ).sort();
    return ["all", ...groups];
  }, [exercises]);

  const filteredExercises = useMemo(() => {
    const query = exerciseSearch.trim().toLowerCase();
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
        (exercise.notes?.toLowerCase().includes(query) ?? false) ||
        (machine?.custom_name.toLowerCase().includes(query) ?? false)
      );
    });
  }, [exerciseSearch, exercises, machineMap, muscleFilter]);

  async function handleToggleArchive(routine: Routine) {
    try {
      await upsertRoutineMutation.mutateAsync({
        routine: {
          id: routine.id,
          name: routine.name,
          description: routine.description,
          scheduled_days: routine.scheduled_days,
          is_archived: !routine.is_archived,
        },
      });
      toast.success(
        routine.is_archived
          ? `Restored "${routine.name}".`
          : `Archived "${routine.name}".`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update routine.",
      );
    }
  }

  async function handleConfirmDeleteRoutine() {
    if (!deleteRoutineTarget) return;
    try {
      await deleteRoutineMutation.mutateAsync(deleteRoutineTarget.id);
      toast.success(`Deleted "${deleteRoutineTarget.name}".`);
      setDeleteRoutineTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete routine.",
      );
    }
  }

  async function handleConfirmDeleteExercise() {
    if (!deleteExerciseTarget) return;
    try {
      await deleteExerciseMutation.mutateAsync(deleteExerciseTarget.id);
      toast.success(`Deleted "${deleteExerciseTarget.name}".`);
      setDeleteExerciseTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete exercise.",
      );
    }
  }

  if (routinesPending && exercisesPending) {
    return <RoutinesSkeleton />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Training Split
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight">
            Routines &amp; Exercises
          </h1>
        </div>

        {activeTab === "routines" ? (
          canWrite ? (
            <Button asChild variant="forge" size="sm">
              <Link href="/routines/new">
                <Plus className="size-4" aria-hidden="true" />
                New routine
              </Link>
            </Button>
          ) : (
            <Button type="button" variant="forge" size="sm" disabled>
              <Plus className="size-4" aria-hidden="true" />
              New routine
            </Button>
          )
        ) : (
          <Button
            type="button"
            variant="forge"
            size="sm"
            disabled={!canWrite}
            onClick={() => setExerciseDialog({ open: true, existing: null })}
          >
            <Plus className="size-4" aria-hidden="true" />
            New exercise
          </Button>
        )}
      </div>

      {!canWrite ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>
            Read-only mode: your trial has ended. You can view your routines and
            exercise library, but creating or editing requires an active plan.
          </p>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Routines and exercises sections"
        className="grid grid-cols-2 border-b border-border/80"
      >
        <button
          id="tab-routines"
          type="button"
          role="tab"
          aria-selected={activeTab === "routines"}
          onClick={() => setActiveTab("routines")}
          className={cn(
            "relative flex min-h-11 items-center justify-center gap-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            activeTab === "routines"
              ? "text-foreground after:absolute after:inset-x-4 after:bottom-0 after:border-b-2 after:border-forge"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <ClipboardList className="size-4" aria-hidden="true" />
          <span>Routines</span>
          <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
            {activeRoutines.length}
          </span>
        </button>

        <button
          id="tab-exercises"
          type="button"
          role="tab"
          aria-selected={activeTab === "exercises"}
          onClick={() => setActiveTab("exercises")}
          className={cn(
            "relative flex min-h-11 items-center justify-center gap-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            activeTab === "exercises"
              ? "text-foreground after:absolute after:inset-x-4 after:bottom-0 after:border-b-2 after:border-forge"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Dumbbell className="size-4" aria-hidden="true" />
          <span>Exercises</span>
          <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
            {exercises.length}
          </span>
        </button>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-routines"
        hidden={activeTab !== "routines"}
      >
        <div className="flex flex-col gap-4">
          {archivedRoutines.length > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                {showArchived
                  ? `Showing ${archivedRoutines.length} archived`
                  : `${activeRoutines.length} active routine${activeRoutines.length === 1 ? "" : "s"}`}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowArchived((prev) => !prev)}
              >
                {showArchived ? "Show active" : `Archived (${archivedRoutines.length})`}
              </Button>
            </div>
          ) : null}

          {visibleRoutines.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {visibleRoutines.map((routine) => (
                <li key={routine.id}>
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/routines/${routine.id}`}
                          className="group min-w-0 flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <div className="flex items-center gap-1.5">
                            <h2 className="truncate text-base font-semibold tracking-tight text-foreground group-hover:text-forge">
                              {routine.name}
                            </h2>
                            <ChevronRight
                              className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </div>
                          {routine.description ? (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                              {routine.description}
                            </p>
                          ) : null}
                        </Link>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!canWrite || upsertRoutineMutation.isPending}
                            aria-label={
                              routine.is_archived
                                ? `Restore ${routine.name}`
                                : `Archive ${routine.name}`
                            }
                            onClick={() => handleToggleArchive(routine)}
                          >
                            {routine.is_archived ? (
                              <ArchiveRestore
                                className="size-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <Archive className="size-4" aria-hidden="true" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!canWrite}
                            aria-label={`Delete ${routine.name}`}
                            onClick={() => setDeleteRoutineTarget(routine)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays
                          className="size-3.5 shrink-0 text-forge"
                          aria-hidden="true"
                        />
                        <span>{formatScheduledDays(routine.scheduled_days)}</span>
                      </div>

                      <Button asChild variant="outline" size="sm">
                        <Link href={`/routines/${routine.id}`}>
                          <Pencil className="size-3.5" aria-hidden="true" />
                          {canWrite ? "Edit split" : "View split"}
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <Card>
              <CardHeader>
                <div className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-forge">
                  <ClipboardList className="size-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold">
                  {showArchived
                    ? "No archived routines"
                    : "Build your weekly training split"}
                </h2>
                <CardDescription>
                  {showArchived
                    ? "Archived routines appear here so you can restore old splits anytime."
                    : "Group exercises into routines (e.g., Push, Pull, Legs) and assign them to weekdays so Today's dashboard tracks your daily ticks automatically."}
                </CardDescription>
              </CardHeader>
              {!showArchived ? (
                <CardContent className="flex flex-wrap gap-2">
                  {canWrite ? (
                    <Button asChild variant="forge">
                      <Link href="/routines/new">
                        <Plus className="size-4" aria-hidden="true" />
                        Create first routine
                      </Link>
                    </Button>
                  ) : (
                    <Button type="button" variant="forge" disabled>
                      Create first routine
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveTab("exercises")}
                  >
                    Manage exercises
                  </Button>
                </CardContent>
              ) : null}
            </Card>
          )}
        </div>
      </div>

      <div
        role="tabpanel"
        aria-labelledby="tab-exercises"
        hidden={activeTab !== "exercises"}
      >
        <div className="flex flex-col gap-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={exerciseSearch}
              onChange={(e) => setExerciseSearch(e.target.value)}
              placeholder="Search exercises, muscle groups, or machines..."
              aria-label="Search exercises"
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

          {filteredExercises.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {filteredExercises.map((exercise) => {
                const machine = exercise.user_machine_id
                  ? machineMap.get(exercise.user_machine_id)
                  : null;
                const template = machine?.template_id
                  ? templateMap.get(machine.template_id)
                  : null;
                const machineChips = machine
                  ? extractMachineSettingChips(machine.settings, template)
                  : [];

                return (
                  <li key={exercise.id}>
                    <Card>
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
                              {exercise.name}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <Badge variant="secondary">
                                {exercise.muscle_group}
                              </Badge>
                              {exercise.timer_mode !== "none" ? (
                                <Badge variant="forge">
                                  <Timer
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  {formatTimerModeLabel(exercise.timer_mode)}
                                </Badge>
                              ) : null}
                              {exercise.default_rest_sec !== null ? (
                                <Badge variant="outline" className="tabular-nums">
                                  <Clock
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  Rest{" "}
                                  {formatDurationCompact(
                                    exercise.default_rest_sec,
                                  )}
                                </Badge>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={!canWrite}
                              aria-label={`Edit ${exercise.name}`}
                              onClick={() =>
                                setExerciseDialog({
                                  open: true,
                                  existing: exercise,
                                })
                              }
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={!canWrite}
                              aria-label={`Delete ${exercise.name}`}
                              onClick={() => setDeleteExerciseTarget(exercise)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>

                      {machine || exercise.notes ? (
                        <CardContent className="flex flex-col gap-2.5 pt-1">
                          {machine ? (
                            <div className="rounded-lg border border-border/75 bg-background/50 p-2.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                <SlidersHorizontal
                                  className="size-3.5 text-forge"
                                  aria-hidden="true"
                                />
                                <span>{machine.custom_name}</span>
                              </div>
                              {machineChips.length > 0 ? (
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {machineChips.map((chip) => (
                                    <span
                                      key={chip.key}
                                      className="rounded-md bg-secondary/75 px-2 py-0.5 text-[11px] font-medium text-foreground"
                                    >
                                      <span className="text-muted-foreground">
                                        {chip.label}:
                                      </span>{" "}
                                      {chip.value}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          {exercise.notes ? (
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {exercise.notes}
                            </p>
                          ) : null}
                        </CardContent>
                      ) : null}
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : exercises.length > 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No exercises match your search or filter.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-forge">
                  <Dumbbell className="size-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold">
                  Create your exercise library
                </h2>
                <CardDescription>
                  Add the lifts and movements you perform, attach your saved
                  machine pin configs, and configure optional timers or custom
                  rest periods.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="forge"
                  disabled={!canWrite}
                  onClick={() =>
                    setExerciseDialog({ open: true, existing: null })
                  }
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add first exercise
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ExerciseEditorDialog
        open={exerciseDialog.open}
        onClose={() => setExerciseDialog({ open: false })}
        existing={exerciseDialog.existing}
        machines={machines}
        templates={templates}
        globalRestSec={globalRestSec}
        canWrite={canWrite}
      />

      <ConfirmDialog
        open={Boolean(deleteRoutineTarget)}
        onClose={() => setDeleteRoutineTarget(null)}
        onConfirm={handleConfirmDeleteRoutine}
        title={`Delete "${deleteRoutineTarget?.name ?? "routine"}"?`}
        description="This permanently removes the routine split. Past completed workout logs will remain in your history."
        confirmLabel="Delete routine"
        isPending={deleteRoutineMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteExerciseTarget)}
        onClose={() => setDeleteExerciseTarget(null)}
        onConfirm={handleConfirmDeleteExercise}
        title={`Delete "${deleteExerciseTarget?.name ?? "exercise"}"?`}
        description="This removes the exercise from your library and any routines using it."
        confirmLabel="Delete exercise"
        isPending={deleteExerciseMutation.isPending}
      />
    </div>
  );
}
