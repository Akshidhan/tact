"use client";

import { useMemo, useState } from "react";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";
import {
  formatMachineCategory,
  parseTemplateAttributes,
} from "@/features/machines/lib/machine-settings";
import { cn } from "@/lib/utils";
import type { MachineTemplate } from "@/types/database";

export function TemplatePickerDialog({
  open,
  onClose,
  templates,
  onSelectTemplate,
  onCreateCustom,
}: {
  open: boolean;
  onClose: () => void;
  templates: readonly MachineTemplate[];
  onSelectTemplate: (template: MachineTemplate) => void;
  onCreateCustom: () => void;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(templates.map((t) => t.category))).sort();
    return ["all", ...unique];
  }, [templates]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return templates.filter((template) => {
      if (category !== "all" && template.category !== category) return false;
      if (!query) return true;
      return (
        template.name.toLowerCase().includes(query) ||
        formatMachineCategory(template.category).toLowerCase().includes(query)
      );
    });
  }, [category, search, templates]);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Choose a machine template"
      description="Start from a predefined gym blueprint with pre-wired pin fields, or build a custom machine from scratch."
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
            placeholder="Search templates (e.g. Lat Pulldown, Leg Press)"
            aria-label="Search machine templates"
            className="pl-10"
          />
        </div>

        <div
          data-no-page-swipe="true"
          className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
        >
          {categories.map((cat) => {
            const isSelected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCategory(cat)}
                className={cn(
                  "min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-snappy)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isSelected
                    ? "border-forge bg-forge/15 text-forge"
                    : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground",
                )}
              >
                {cat === "all" ? "All" : formatMachineCategory(cat)}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          {filtered.map((template) => {
            const attrs = parseTemplateAttributes(template.default_settings);
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => {
                  onClose();
                  onSelectTemplate(template);
                }}
                className="flex flex-col gap-2 rounded-xl border border-border/80 bg-background/60 p-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-snappy)] hover:border-forge/50 hover:bg-card active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {template.name}
                  </span>
                  <Badge variant="secondary">
                    {formatMachineCategory(template.category)}
                  </Badge>
                </div>

                {attrs.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {attrs.map((attr) => (
                      <span
                        key={attr.key}
                        className="rounded-md bg-secondary/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                      >
                        {attr.label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </button>
            );
          })}

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-6 text-center">
              <SlidersHorizontal
                className="size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-sm text-muted-foreground">
                No templates match &ldquo;{search}&rdquo;.
              </p>
            </div>
          ) : null}
        </div>

        <div className="border-t border-border/80 pt-3">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              onClose();
              onCreateCustom();
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            Create custom machine from scratch
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
