"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { extractMachineSettingChips } from "@/features/machines/lib/machine-settings";
import {
  MUSCLE_GROUPS,
  TIMER_MODE_OPTIONS,
} from "@/features/routines/lib/routine-helpers";
import { useUpsertExercise } from "@/lib/queries/routines";
import { cn } from "@/lib/utils";
import type { TimerMode } from "@/lib/validations/routine";
import type { Exercise, MachineTemplate, UserMachine } from "@/types/database";

function ExerciseEditorForm({
  existing,
  machines,
  templates,
  globalRestSec,
  canWrite,
  onSaved,
  onCancel,
}: {
  existing?: Exercise | null;
  machines: readonly UserMachine[];
  templates: readonly MachineTemplate[];
  globalRestSec: number;
  canWrite: boolean;
  onSaved: (exercise: Exercise) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [muscleGroup, setMuscleGroup] = useState(
    existing?.muscle_group ?? MUSCLE_GROUPS[0],
  );
  const [userMachineId, setUserMachineId] = useState(
    existing?.user_machine_id ?? "",
  );
  const [timerMode, setTimerMode] = useState<TimerMode>(
    (existing?.timer_mode as TimerMode) ?? "none",
  );
  const [defaultRestInput, setDefaultRestInput] = useState(
    existing?.default_rest_sec !== null &&
      existing?.default_rest_sec !== undefined
      ? String(existing.default_rest_sec)
      : "",
  );
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const upsertMutation = useUpsertExercise();

  const muscleOptions = useMemo(() => {
    const base: string[] = [...MUSCLE_GROUPS];
    if (muscleGroup && !base.includes(muscleGroup)) {
      base.unshift(muscleGroup);
    }
    return base;
  }, [muscleGroup]);

  const selectedMachine = useMemo(
    () => machines.find((m) => m.id === userMachineId) ?? null,
    [machines, userMachineId],
  );

  const selectedMachineChips = useMemo(() => {
    if (!selectedMachine) return [];
    const template = selectedMachine.template_id
      ? templates.find((t) => t.id === selectedMachine.template_id)
      : null;
    return extractMachineSettingChips(selectedMachine.settings, template);
  }, [selectedMachine, templates]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Exercise name is required.");
      return;
    }

    let parsedRestSec: number | null = null;
    if (defaultRestInput.trim() !== "") {
      const num = Number(defaultRestInput.trim());
      if (!Number.isInteger(num) || num < 0 || num > 600) {
        setErrorMessage("Rest timer override must be between 0 and 600 seconds.");
        return;
      }
      parsedRestSec = num;
    }

    try {
      const saved = await upsertMutation.mutateAsync({
        id: existing?.id,
        name: trimmedName,
        muscle_group: muscleGroup.trim() || "Other",
        user_machine_id: userMachineId || null,
        timer_mode: timerMode,
        default_rest_sec: parsedRestSec,
        notes: notes.trim() || null,
      });
      toast.success(existing ? "Exercise updated." : "Exercise created.");
      onSaved(saved);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save exercise.";
      setErrorMessage(message);
      toast.error(message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="exercise-name">Exercise name</Label>
        <Input
          id="exercise-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Wide-Grip Lat Pulldown"
          maxLength={100}
          required
          autoFocus
          disabled={!canWrite || upsertMutation.isPending}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="exercise-muscle-group">Muscle group</Label>
        <Select
          id="exercise-muscle-group"
          value={muscleGroup}
          onChange={(e) => setMuscleGroup(e.target.value)}
          disabled={!canWrite || upsertMutation.isPending}
        >
          {muscleOptions.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="exercise-machine">Linked machine setup (optional)</Label>
          <Link
            href="/machines"
            className="text-xs font-medium text-forge hover:underline"
          >
            Manage machines
          </Link>
        </div>
        <Select
          id="exercise-machine"
          value={userMachineId}
          onChange={(e) => setUserMachineId(e.target.value)}
          disabled={!canWrite || upsertMutation.isPending}
        >
          <option value="">No linked machine (free weights / bodyweight)</option>
          {machines.map((machine) => (
            <option key={machine.id} value={machine.id}>
              {machine.custom_name}
            </option>
          ))}
        </Select>

        {selectedMachineChips.length > 0 ? (
          <div className="mt-1 flex flex-wrap gap-1.5 rounded-lg border border-border/70 bg-background/50 p-2.5">
            {selectedMachineChips.map((chip) => (
              <span
                key={chip.key}
                className="rounded-md bg-secondary/75 px-2 py-0.5 text-[11px] font-medium text-foreground"
              >
                <span className="text-muted-foreground">{chip.label}:</span>{" "}
                {chip.value}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-foreground">
          Optional exercise timer (FR-3.2)
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {TIMER_MODE_OPTIONS.map((option) => {
            const active = timerMode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                disabled={!canWrite || upsertMutation.isPending}
                onClick={() => setTimerMode(option.value)}
                className={cn(
                  "min-h-11 rounded-lg border px-2 text-xs font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-forge bg-forge/15 text-forge"
                    : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          {
            TIMER_MODE_OPTIONS.find((option) => option.value === timerMode)
              ?.hint
          }
        </p>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="exercise-rest-sec">
          Per-exercise rest override in seconds (optional)
        </Label>
        <Input
          id="exercise-rest-sec"
          type="text"
          inputMode="numeric"
          value={defaultRestInput}
          onChange={(e) => setDefaultRestInput(e.target.value)}
          placeholder={`Leave blank for global default (${globalRestSec}s)`}
          disabled={!canWrite || upsertMutation.isPending}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="exercise-notes">Form cues / notes (optional)</Label>
        <Textarea
          id="exercise-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. 2-second eccentric, pause at chest."
          maxLength={500}
          disabled={!canWrite || upsertMutation.isPending}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={upsertMutation.isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="forge"
          disabled={!canWrite || upsertMutation.isPending}
        >
          {upsertMutation.isPending
            ? "Saving..."
            : existing
              ? "Save changes"
              : "Add exercise"}
        </Button>
      </div>
    </form>
  );
}

export function ExerciseEditorDialog({
  open,
  onClose,
  existing,
  machines,
  templates,
  globalRestSec,
  canWrite,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  existing?: Exercise | null;
  machines: readonly UserMachine[];
  templates: readonly MachineTemplate[];
  globalRestSec: number;
  canWrite: boolean;
  onSaved?: (exercise: Exercise) => void;
}) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={existing ? "Edit exercise" : "New exercise"}
      description="Link a configured machine and optional timer or rest override for fast one-handed gym logging."
    >
      <ExerciseEditorForm
        key={existing?.id ?? "new-exercise"}
        existing={existing}
        machines={machines}
        templates={templates}
        globalRestSec={globalRestSec}
        canWrite={canWrite}
        onCancel={onClose}
        onSaved={(saved) => {
          onSaved?.(saved);
          onClose();
        }}
      />
    </ModalDialog>
  );
}
