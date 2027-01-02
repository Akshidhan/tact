"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Layers,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { MachinesSkeleton } from "@/components/layout/page-skeletons";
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
import { MachineEditorDialog } from "@/features/machines/components/machine-editor-dialog";
import { TemplatePickerDialog } from "@/features/machines/components/template-picker-dialog";
import {
  extractMachineSettingChips,
  formatMachineCategory,
} from "@/features/machines/lib/machine-settings";
import {
  useDeleteUserMachine,
  useMachineTemplates,
  useUserMachines,
} from "@/lib/queries/machines";
import { useSubscription } from "@/lib/queries/profile";
import { isSubscriptionActive } from "@/lib/validations/profile";
import type { MachineTemplate, UserMachine } from "@/types/database";

export function MachinesView() {
  const { data: machines = [], isPending: machinesPending } = useUserMachines();
  const { data: templates = [], isPending: templatesPending } =
    useMachineTemplates();
  const { data: subscription } = useSubscription();
  const deleteMutation = useDeleteUserMachine();

  const [search, setSearch] = useState("");
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    template?: MachineTemplate | null;
    existing?: UserMachine | null;
  }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<UserMachine | null>(null);

  const canWrite = subscription ? isSubscriptionActive(subscription) : true;

  const templateMap = useMemo(
    () => new Map(templates.map((template) => [template.id, template])),
    [templates],
  );

  const filteredMachines = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return machines;
    return machines.filter((machine) => {
      const template = machine.template_id
        ? templateMap.get(machine.template_id)
        : null;
      const chips = extractMachineSettingChips(machine.settings, template);
      return (
        machine.custom_name.toLowerCase().includes(query) ||
        (machine.notes?.toLowerCase().includes(query) ?? false) ||
        (template?.name.toLowerCase().includes(query) ?? false) ||
        chips.some(
          (chip) =>
            chip.label.toLowerCase().includes(query) ||
            chip.value.toLowerCase().includes(query),
        )
      );
    });
  }, [machines, search, templateMap]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(`Removed "${deleteTarget.custom_name}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete machine.",
      );
    }
  }

  if (machinesPending && templatesPending) {
    return <MachinesSkeleton />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Setup Memory
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight">
            Machine Configs
          </h1>
        </div>

        <Button
          type="button"
          variant="forge"
          size="sm"
          disabled={!canWrite}
          onClick={() => setTemplatePickerOpen(true)}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add machine
        </Button>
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
            Read-only mode: your trial has ended. You can still reference all
            saved machine pins, but creating or editing machines requires an
            active plan.
          </p>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter your machines or pins..."
            aria-label="Filter configured machines"
            className="pl-10"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={!canWrite}
          onClick={() =>
            setEditorState({ open: true, template: null, existing: null })
          }
          className="shrink-0"
        >
          Custom
        </Button>
      </div>

      {filteredMachines.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {filteredMachines.map((machine) => {
            const template = machine.template_id
              ? templateMap.get(machine.template_id)
              : null;
            const chips = extractMachineSettingChips(machine.settings, template);

            return (
              <li key={machine.id}>
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
                          {machine.custom_name}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {template ? (
                            <Badge variant="secondary">
                              {formatMachineCategory(template.category)}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Custom</Badge>
                          )}
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {chips.length}{" "}
                            {chips.length === 1 ? "pin" : "pins"} saved
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={!canWrite}
                          aria-label={`Edit ${machine.custom_name}`}
                          onClick={() =>
                            setEditorState({
                              open: true,
                              template,
                              existing: machine,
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
                          aria-label={`Delete ${machine.custom_name}`}
                          onClick={() => setDeleteTarget(machine)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-3">
                    {chips.length > 0 ? (
                      <dl className="flex flex-wrap gap-1.5">
                        {chips.map((chip) => (
                          <div
                            key={chip.key}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/60 px-2.5 py-1 text-xs"
                          >
                            <dt className="text-muted-foreground">
                              {chip.label}:
                            </dt>
                            <dd className="font-semibold tabular-nums text-foreground">
                              {chip.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No pin attributes saved yet. Tap edit to record your
                        seat, pad, or attachment settings.
                      </p>
                    )}

                    {machine.notes ? (
                      <p className="rounded-lg bg-secondary/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                        {machine.notes}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : machines.length > 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No saved machines match &ldquo;{search}&rdquo;.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-forge">
              <SlidersHorizontal className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold">
              Save your gym machine pins once
            </h2>
            <CardDescription>
              Pick from {templates.length || 15} predefined templates or create
              custom machine configs so your exact seat height, pads, and grips
              show up automatically mid-workout.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="forge"
              disabled={!canWrite}
              onClick={() => setTemplatePickerOpen(true)}
            >
              <Layers className="size-4" aria-hidden="true" />
              Browse templates
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!canWrite}
              onClick={() =>
                setEditorState({ open: true, template: null, existing: null })
              }
            >
              <Plus className="size-4" aria-hidden="true" />
              Custom machine
            </Button>
          </CardContent>
        </Card>
      )}

      <TemplatePickerDialog
        open={templatePickerOpen}
        onClose={() => setTemplatePickerOpen(false)}
        templates={templates}
        onSelectTemplate={(template) =>
          setEditorState({ open: true, template, existing: null })
        }
        onCreateCustom={() =>
          setEditorState({ open: true, template: null, existing: null })
        }
      />

      <MachineEditorDialog
        open={editorState.open}
        onClose={() => setEditorState({ open: false })}
        template={editorState.template}
        existing={editorState.existing}
        canWrite={canWrite}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deleteTarget?.custom_name ?? "machine"}"?`}
        description="Exercises linked to this machine will stay in your library, but their pinned machine setup will be detached."
        confirmLabel="Delete machine"
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
