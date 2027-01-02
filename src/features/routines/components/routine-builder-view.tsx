"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  SlidersHorizontal,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { RoutinesSkeleton } from "@/components/layout/page-skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { extractMachineSettingChips } from "@/features/machines/lib/machine-settings";
import { WeekdayPicker } from "@/features/onboarding/components/weekday-picker";
import { ExerciseEditorDialog } from "@/features/routines/components/exercise-editor-dialog";
import { ExercisePickerDialog } from "@/features/routines/components/exercise-picker-dialog";
import {
  formatTimerModeLabel,
  moveItem,
} from "@/features/routines/lib/routine-helpers";
import { useMachineTemplates, useUserMachines } from "@/lib/queries/machines";
import { useProfile, useSubscription } from "@/lib/queries/profile";
import {
  useExercises,
  useRoutineWithExercises,
  useUpsertRoutine,
  type RoutineWithExercises,
} from "@/lib/queries/routines";
import { isSubscriptionActive } from "@/lib/validations/profile";
import type { Exercise, MachineTemplate, UserMachine } from "@/types/database";

type DraftRoutineExercise = {
  localId: string;
  exerciseId: string;
  targetSets: string;
  targetReps: string;
  durationSec: string;
};

function createDraftItems(
  routine: RoutineWithExercises | null | undefined,
): DraftRoutineExercise[] {
  if (!routine) return [];
  return routine.routine_exercises.map((item) => ({
    localId: item.id,
    exerciseId: item.exercise_id,
    targetSets: String(item.target_sets),
    targetReps: item.target_reps,
    durationSec:
      item.duration_sec !== null && item.duration_sec !== undefined
        ? String(item.duration_sec)
        : "",
  }));
}

function RoutineBuilderForm({
  routine,
  exercises,
  machines,
  templates,
  globalRestSec,
  canWrite,
}: {
  routine: RoutineWithExercises | null;
  exercises: readonly Exercise[];
  machines: readonly UserMachine[];
  templates: readonly MachineTemplate[];
  globalRestSec: number;
  canWrite: boolean;
}) {
  const router = useRouter();
  const upsertMutation = useUpsertRoutine();

  const [name, setName] = useState(routine?.name ?? "");
  const [description, setDescription] = useState(routine?.description ?? "");
  const [scheduledDays, setScheduledDays] = useState<number[]>(
    routine?.scheduled_days ?? [],
  );
  const [items, setItems] = useState<DraftRoutineExercise[]>(() =>
    createDraftItems(routine),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [createExerciseOpen, setCreateExerciseOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of exercises) {
      map.set(ex.id, ex);
    }
    if (routine) {
      for (const re of routine.routine_exercises) {
        if (re.exercises && !map.has(re.exercises.id)) {
          map.set(re.exercises.id, re.exercises);
        }
      }
    }
    return map;
  }, [exercises, routine]);

  const machineMap = useMemo(
    () => new Map(machines.map((m) => [m.id, m])),
    [machines],
  );
  const templateMap = useMemo(
    () => new Map(templates.map((t) => [t.id, t])),
    [templates],
  );

  const attachedIds = useMemo(
    () => new Set(items.map((item) => item.exerciseId)),
    [items],
  );

  function attachExercise(exercise: Exercise) {
    setItems((prev) => [
      ...prev,
      {
        localId: `draft-${Date.now()}-${prev.length}`,
        exerciseId: exercise.id,
        targetSets: "3",
        targetReps: exercise.timer_mode === "none" ? "8-12" : "1",
        durationSec: exercise.timer_mode === "countdown" ? "60" : "",
      },
    ]);
  }

  function updateItem(
    localId: string,
    field: "targetSets" | "targetReps" | "durationSec",
    value: string,
  ) {
    setItems((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item,
      ),
    );
  }

  function handleMove(index: number, delta: -1 | 1) {
    setItems((prev) => moveItem(prev, index, index + delta));
  }

  function handleRemove(localId: string) {
    setItems((prev) => prev.filter((item) => item.localId !== localId));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Give your routine a name (e.g. Upper Push).");
      return;
    }

    const parsedExercises = [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const setsNum = Number(item.targetSets.trim());
      if (!Number.isInteger(setsNum) || setsNum < 1 || setsNum > 50) {
        setErrorMessage(`Exercise #${index + 1}: Sets must be between 1 and 50.`);
        return;
      }

      const repsStr = item.targetReps.trim();
      if (!repsStr) {
        setErrorMessage(`Exercise #${index + 1}: Enter target reps (e.g. 8-12).`);
        return;
      }

      let durationSec: number | null = null;
      if (item.durationSec.trim() !== "") {
        const durNum = Number(item.durationSec.trim());
        if (!Number.isInteger(durNum) || durNum <= 0 || durNum > 7200) {
          setErrorMessage(
            `Exercise #${index + 1}: Duration must be between 1 and 7200 seconds.`,
          );
          return;
        }
        durationSec = durNum;
      }

      parsedExercises.push({
        exercise_id: item.exerciseId,
        sort_order: index,
        target_sets: setsNum,
        target_reps: repsStr,
        duration_sec: durationSec,
      });
    }

    try {
      await upsertMutation.mutateAsync({
        routine: {
          id: routine?.id,
          name: trimmedName,
          description: description.trim() || null,
          scheduled_days: scheduledDays,
          is_archived: routine?.is_archived ?? false,
        },
        exercises: parsedExercises,
      });
      toast.success(routine ? "Routine updated." : "Routine created.");
      router.push("/routines");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save routine.";
      setErrorMessage(message);
      toast.error(message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon" aria-label="Back to routines">
          <Link href="/routines">
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </Button>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Routine Builder
          </p>
          <h1 className="text-xl font-bold tracking-tight">
            {routine ? routine.name : "New routine"}
          </h1>
        </div>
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
            Read-only mode: your trial has ended. Renew your plan to edit or
            save routines.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="routine-name">Routine name</Label>
            <Input
              id="routine-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Upper Push, Pull Day, Legs A"
              maxLength={100}
              required
              disabled={!canWrite || upsertMutation.isPending}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="routine-description">Description (optional)</Label>
            <Textarea
              id="routine-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Focus notes, warm-up cue, or hypertrophy block..."
              maxLength={500}
              className="min-h-20"
              disabled={!canWrite || upsertMutation.isPending}
            />
          </div>

          <WeekdayPicker
            value={scheduledDays}
            onChange={(next) => {
              if (!canWrite || upsertMutation.isPending) return;
              setScheduledDays(next);
            }}
            legend="Scheduled training days"
            showPresets={false}
            idPrefix="routine-day"
          />
        </CardContent>
      </Card>

      <section aria-labelledby="routine-exercises-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="routine-exercises-heading"
            className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Exercises ({items.length})
          </h2>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canWrite || upsertMutation.isPending}
              onClick={() => setCreateExerciseOpen(true)}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              New
            </Button>
            <Button
              type="button"
              variant="forge"
              size="sm"
              disabled={!canWrite || upsertMutation.isPending}
              onClick={() => setPickerOpen(true)}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add exercise
            </Button>
          </div>
        </div>

        {items.length > 0 ? (
          <ol className="flex flex-col gap-3">
            {items.map((item, index) => {
              const exercise = exerciseMap.get(item.exerciseId);
              const machine = exercise?.user_machine_id
                ? machineMap.get(exercise.user_machine_id)
                : null;
              const template = machine?.template_id
                ? templateMap.get(machine.template_id)
                : null;
              const chips = machine
                ? extractMachineSettingChips(machine.settings, template)
                : [];
              const showTimerBadge =
                exercise && exercise.timer_mode !== "none";

              return (
                <li key={item.localId}>
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-bold tabular-nums text-foreground">
                              {index + 1}
                            </span>
                            <h3 className="truncate text-sm font-semibold text-foreground">
                              {exercise?.name ?? "Exercise"}
                            </h3>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {exercise ? (
                              <Badge variant="secondary">
                                {exercise.muscle_group}
                              </Badge>
                            ) : null}
                            {showTimerBadge ? (
                              <Badge variant="forge">
                                <Timer className="size-3" aria-hidden="true" />
                                {formatTimerModeLabel(exercise.timer_mode)}
                              </Badge>
                            ) : null}
                            {machine ? (
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <SlidersHorizontal
                                  className="size-3 text-forge"
                                  aria-hidden="true"
                                />
                                {machine.custom_name}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={
                              !canWrite ||
                              index === 0 ||
                              upsertMutation.isPending
                            }
                            aria-label={`Move ${exercise?.name ?? "exercise"} up`}
                            onClick={() => handleMove(index, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={
                              !canWrite ||
                              index === items.length - 1 ||
                              upsertMutation.isPending
                            }
                            aria-label={`Move ${exercise?.name ?? "exercise"} down`}
                            onClick={() => handleMove(index, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={!canWrite || upsertMutation.isPending}
                            aria-label={`Remove ${exercise?.name ?? "exercise"}`}
                            onClick={() => handleRemove(item.localId)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="flex flex-col gap-3 pt-1">
                      {chips.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {chips.map((chip) => (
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

                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex flex-col gap-1">
                          <Label
                            htmlFor={`sets-${item.localId}`}
                            className="text-xs text-muted-foreground"
                          >
                            Sets
                          </Label>
                          <Input
                            id={`sets-${item.localId}`}
                            type="text"
                            inputMode="numeric"
                            value={item.targetSets}
                            onChange={(e) =>
                              updateItem(
                                item.localId,
                                "targetSets",
                                e.target.value,
                              )
                            }
                            disabled={!canWrite || upsertMutation.isPending}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <Label
                            htmlFor={`reps-${item.localId}`}
                            className="text-xs text-muted-foreground"
                          >
                            Target reps
                          </Label>
                          <Input
                            id={`reps-${item.localId}`}
                            type="text"
                            value={item.targetReps}
                            onChange={(e) =>
                              updateItem(
                                item.localId,
                                "targetReps",
                                e.target.value,
                              )
                            }
                            placeholder="8-12"
                            disabled={!canWrite || upsertMutation.isPending}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <Label
                            htmlFor={`duration-${item.localId}`}
                            className="text-xs text-muted-foreground"
                          >
                            Duration (s)
                          </Label>
                          <Input
                            id={`duration-${item.localId}`}
                            type="text"
                            inputMode="numeric"
                            value={item.durationSec}
                            onChange={(e) =>
                              updateItem(
                                item.localId,
                                "durationSec",
                                e.target.value,
                              )
                            }
                            placeholder={showTimerBadge ? "60" : "Optional"}
                            disabled={!canWrite || upsertMutation.isPending}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ol>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No exercises in this routine yet. Add from your library or
                create a new lift.
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={!canWrite || upsertMutation.isPending}
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add first exercise
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button asChild variant="outline">
          <Link href="/routines">Cancel</Link>
        </Button>
        <Button
          type="submit"
          variant="forge"
          disabled={!canWrite || upsertMutation.isPending}
        >
          {upsertMutation.isPending
            ? "Saving..."
            : routine
              ? "Save routine"
              : "Create routine"}
        </Button>
      </div>

      <ExercisePickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercises={exercises}
        machines={machines}
        attachedIds={attachedIds}
        onPickExercise={attachExercise}
        onCreateNew={() => setCreateExerciseOpen(true)}
      />

      <ExerciseEditorDialog
        open={createExerciseOpen}
        onClose={() => setCreateExerciseOpen(false)}
        machines={machines}
        templates={templates}
        globalRestSec={globalRestSec}
        canWrite={canWrite}
        onSaved={attachExercise}
      />
    </form>
  );
}

export function RoutineBuilderView({
  routineId = null,
}: {
  routineId?: string | null;
}) {
  const {
    data: routine,
    isPending: routinePending,
    isError: routineError,
  } = useRoutineWithExercises(routineId);
  const { data: exercises = [], isPending: exercisesPending } = useExercises();
  const { data: machines = [] } = useUserMachines();
  const { data: templates = [] } = useMachineTemplates();
  const { data: profile } = useProfile();
  const { data: subscription } = useSubscription();

  const canWrite = subscription ? isSubscriptionActive(subscription) : true;
  const globalRestSec = profile?.default_rest ?? 90;

  if ((routineId && routinePending) || exercisesPending) {
    return <RoutinesSkeleton />;
  }

  if (routineId && (routineError || !routine)) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 py-6">
          <p className="text-sm font-medium text-foreground">
            We couldn&apos;t load that routine.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/routines">Back to routines</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <RoutineBuilderForm
      key={routine?.id ?? "new-routine"}
      routine={routine ?? null}
      exercises={exercises}
      machines={machines}
      templates={templates}
      globalRestSec={globalRestSec}
      canWrite={canWrite}
    />
  );
}
