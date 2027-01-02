"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  buildInitialMachineFormState,
  formatMachineCategory,
  serializeMachineSettings,
  type CustomAttributeRow,
  type TemplateFieldFormValue,
} from "@/features/machines/lib/machine-settings";
import { useUpsertUserMachine } from "@/lib/queries/machines";
import type { MachineTemplate, UserMachine } from "@/types/database";

function MachineEditorForm({
  template,
  existing,
  canWrite,
  onSaved,
  onCancel,
}: {
  template?: MachineTemplate | null;
  existing?: UserMachine | null;
  canWrite: boolean;
  onSaved: (saved: UserMachine) => void;
  onCancel: () => void;
}) {
  const initial = buildInitialMachineFormState({ template, existing });
  const [customName, setCustomName] = useState(initial.customName);
  const [notes, setNotes] = useState(initial.notes);
  const [templateFields, setTemplateFields] = useState<TemplateFieldFormValue[]>(
    initial.templateFields,
  );
  const [customRows, setCustomRows] = useState<CustomAttributeRow[]>(
    initial.customRows,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const upsertMutation = useUpsertUserMachine();

  function updateTemplateField(index: number, value: string | boolean) {
    setTemplateFields((prev) =>
      prev.map((field, idx) => (idx === index ? { ...field, value } : field)),
    );
  }

  function addCustomRow() {
    setCustomRows((prev) => [
      ...prev,
      { id: `custom-${Date.now()}-${prev.length}`, label: "", value: "" },
    ]);
  }

  function updateCustomRow(
    id: string,
    key: "label" | "value",
    nextValue: string,
  ) {
    setCustomRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [key]: nextValue } : row)),
    );
  }

  function removeCustomRow(id: string) {
    setCustomRows((prev) => prev.filter((row) => row.id !== id));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = customName.trim();
    if (!trimmedName) {
      setErrorMessage("Enter a name for this machine.");
      return;
    }

    const settings = serializeMachineSettings(templateFields, customRows);

    try {
      const saved = await upsertMutation.mutateAsync({
        id: existing?.id,
        template_id: existing ? existing.template_id : (template?.id ?? null),
        custom_name: trimmedName,
        settings,
        notes: notes.trim() || null,
      });
      toast.success(
        existing ? "Machine setup updated." : "Machine setup saved.",
      );
      onSaved(saved);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save machine setup.";
      setErrorMessage(message);
      toast.error(message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {template ? (
        <p className="rounded-lg border border-border/70 bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
          Template:{" "}
          <span className="font-semibold text-foreground">{template.name}</span>{" "}
          · {formatMachineCategory(template.category)}
        </p>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="machine-custom-name">Machine name</Label>
        <Input
          id="machine-custom-name"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="e.g. Hammer Strength Lat Pulldown"
          maxLength={100}
          required
          autoFocus
          disabled={!canWrite || upsertMutation.isPending}
        />
      </div>

      {templateFields.length > 0 ? (
        <fieldset className="flex flex-col gap-3 rounded-xl border border-border/80 bg-background/40 p-3.5">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Setup Pins &amp; Defaults
          </legend>

          {templateFields.map((field, index) => {
            const fieldId = `machine-field-${field.key}`;
            return (
              <div key={field.key} className="flex flex-col gap-1.5">
                <Label htmlFor={fieldId}>{field.label}</Label>
                {field.type === "boolean" ? (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={field.value ? "forge" : "outline"}
                      size="sm"
                      disabled={!canWrite || upsertMutation.isPending}
                      onClick={() => updateTemplateField(index, true)}
                    >
                      Yes
                    </Button>
                    <Button
                      type="button"
                      variant={!field.value ? "secondary" : "outline"}
                      size="sm"
                      disabled={!canWrite || upsertMutation.isPending}
                      onClick={() => updateTemplateField(index, false)}
                    >
                      No
                    </Button>
                  </div>
                ) : (
                  <Input
                    id={fieldId}
                    type="text"
                    inputMode={field.type === "number" ? "decimal" : "text"}
                    value={String(field.value)}
                    onChange={(e) => updateTemplateField(index, e.target.value)}
                    placeholder={
                      field.type === "number" ? "e.g. 4" : "e.g. MAG Wide Grip"
                    }
                    disabled={!canWrite || upsertMutation.isPending}
                  />
                )}
              </div>
            );
          })}
        </fieldset>
      ) : null}

      <fieldset className="flex flex-col gap-3 rounded-xl border border-border/80 bg-background/40 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Custom Attributes
          </legend>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCustomRow}
            disabled={!canWrite || upsertMutation.isPending}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add attribute
          </Button>
        </div>

        {customRows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Add any extra setup memory — grip marker, foot plate, bench angle,
            or cable hook.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {customRows.map((row, idx) => (
              <div
                key={row.id}
                className="grid grid-cols-[1fr_1fr_auto] items-center gap-2"
              >
                <Input
                  aria-label={`Custom attribute ${idx + 1} label`}
                  value={row.label}
                  onChange={(e) =>
                    updateCustomRow(row.id, "label", e.target.value)
                  }
                  placeholder="Label (e.g. Grip)"
                  maxLength={80}
                  disabled={!canWrite || upsertMutation.isPending}
                />
                <Input
                  aria-label={`Custom attribute ${idx + 1} value`}
                  value={row.value}
                  onChange={(e) =>
                    updateCustomRow(row.id, "value", e.target.value)
                  }
                  placeholder="Value (e.g. 2nd ring)"
                  maxLength={80}
                  disabled={!canWrite || upsertMutation.isPending}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove custom attribute ${idx + 1}`}
                  onClick={() => removeCustomRow(row.id)}
                  disabled={!canWrite || upsertMutation.isPending}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="machine-notes">Setup notes (optional)</Label>
        <Textarea
          id="machine-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Use the back-corner cable stack with smooth pulley."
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
              : "Save machine"}
        </Button>
      </div>
    </form>
  );
}

export function MachineEditorDialog({
  open,
  onClose,
  template,
  existing,
  canWrite,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  template?: MachineTemplate | null;
  existing?: UserMachine | null;
  canWrite: boolean;
  onSaved?: (saved: UserMachine) => void;
}) {
  const formKey = `${existing?.id ?? "new"}-${template?.id ?? "custom"}`;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        existing
          ? "Edit machine setup"
          : template
            ? `Configure ${template.name}`
            : "New custom machine"
      }
      description="Store your exact seat pins, pad numbers, attachments, and custom cues so they appear during active workouts."
    >
      <MachineEditorForm
        key={formKey}
        template={template}
        existing={existing}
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
