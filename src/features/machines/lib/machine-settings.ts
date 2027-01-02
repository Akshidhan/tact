import {
  machineTemplateDefaultSettingsSchema,
  userMachineSettingsSchema,
  type CustomMachineAttribute,
  type MachineCategory,
  type MachineTemplateAttribute,
  type UserMachineSettings,
} from "@/lib/validations/machine";
import type { Json, MachineTemplate, UserMachine } from "@/types/database";

const CATEGORY_LABELS: Record<MachineCategory, string> = {
  chest: "Chest",
  back: "Back",
  legs: "Legs",
  shoulders: "Shoulders",
  arms: "Arms",
  core: "Core",
  cardio: "Cardio",
  cable: "Cable",
  free_weights: "Free Weights",
  other: "Other",
};

export function formatMachineCategory(category: string): string {
  return (
    CATEGORY_LABELS[category as MachineCategory] ??
    category
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

export function slugifyAttributeKey(label: string): string {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 56);
  return slug || "custom_field";
}

export function humanizeAttributeKey(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function parseTemplateAttributes(
  defaultSettings: Json | null | undefined,
): MachineTemplateAttribute[] {
  if (!defaultSettings || typeof defaultSettings !== "object") {
    return [];
  }

  const parsed = machineTemplateDefaultSettingsSchema.safeParse(defaultSettings);
  return parsed.success ? parsed.data.attributes : [];
}

export type TemplateFieldFormValue = {
  key: string;
  label: string;
  type: "number" | "text" | "boolean";
  value: string | boolean;
};

export type CustomAttributeRow = {
  id: string;
  label: string;
  value: string;
};

export type MachineFormState = {
  customName: string;
  notes: string;
  templateFields: TemplateFieldFormValue[];
  customRows: CustomAttributeRow[];
};

export function buildInitialMachineFormState(params: {
  template?: MachineTemplate | null;
  existing?: UserMachine | null;
}): MachineFormState {
  const { template, existing } = params;
  const templateAttrs = parseTemplateAttributes(template?.default_settings);
  const existingSettings = existing?.settings
    ? userMachineSettingsSchema.safeParse(existing.settings)
    : null;
  const settingsRecord = existingSettings?.success ? existingSettings.data : {};

  const knownKeys = new Set<string>(["custom_attributes"]);
  const templateFields: TemplateFieldFormValue[] = templateAttrs.map((attr) => {
    knownKeys.add(attr.key);
    const saved = settingsRecord[attr.key];

    if (attr.type === "boolean") {
      return {
        key: attr.key,
        label: attr.label,
        type: "boolean",
        value:
          typeof saved === "boolean"
            ? saved
            : typeof attr.default === "boolean"
              ? attr.default
              : false,
      };
    }

    const rawValue =
      saved !== undefined && saved !== null
        ? String(saved)
        : attr.default !== undefined && attr.default !== null
          ? String(attr.default)
          : "";

    return {
      key: attr.key,
      label: attr.label,
      type: attr.type,
      value: rawValue,
    };
  });

  const customRows: CustomAttributeRow[] = [];
  let rowCounter = 1;

  // Preserve any extra top-level scalar settings if a template was edited or absent.
  for (const [key, val] of Object.entries(settingsRecord)) {
    if (knownKeys.has(key) || val === null || val === undefined || Array.isArray(val)) {
      continue;
    }
    customRows.push({
      id: `custom-${rowCounter++}`,
      label: humanizeAttributeKey(key),
      value: String(val),
    });
  }

  if (Array.isArray(settingsRecord.custom_attributes)) {
    for (const attr of settingsRecord.custom_attributes) {
      customRows.push({
        id: `custom-${rowCounter++}`,
        label: attr.label,
        value: String(attr.value),
      });
    }
  }

  return {
    customName: existing?.custom_name ?? template?.name ?? "",
    notes: existing?.notes ?? "",
    templateFields,
    customRows,
  };
}

export function coerceScalarValue(raw: string): string | number {
  const trimmed = raw.trim();
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return trimmed;
}

/**
 * Serializes form inputs into SRS Section 7.2 USER_MACHINES.settings JSONB.
 */
export function serializeMachineSettings(
  templateFields: readonly TemplateFieldFormValue[],
  customRows: readonly CustomAttributeRow[],
): UserMachineSettings {
  const settings: UserMachineSettings = {};
  const usedKeys = new Set<string>(["custom_attributes"]);

  for (const field of templateFields) {
    usedKeys.add(field.key);
    if (field.type === "boolean") {
      settings[field.key] = Boolean(field.value);
      continue;
    }

    const strVal = String(field.value).trim();
    if (!strVal) continue;

    if (field.type === "number") {
      const num = Number(strVal);
      settings[field.key] = Number.isFinite(num) ? num : strVal;
    } else {
      settings[field.key] = strVal;
    }
  }

  const customAttributes: CustomMachineAttribute[] = [];
  for (const row of customRows) {
    const label = row.label.trim();
    const rawVal = row.value.trim();
    if (!label || !rawVal) continue;

    const baseKey = slugifyAttributeKey(label);
    let key = baseKey;
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${baseKey}_${suffix++}`;
    }
    usedKeys.add(key);

    customAttributes.push({
      key,
      label,
      value: coerceScalarValue(rawVal),
    });
  }

  if (customAttributes.length > 0) {
    settings.custom_attributes = customAttributes;
  }

  return settings;
}

export type MachineSettingChip = {
  key: string;
  label: string;
  value: string;
};

/**
 * Extracts compact pinned setup chips for machine cards, exercise badges,
 * and active workout cards (FR-2.2 & FR-3.1).
 */
export function extractMachineSettingChips(
  settings: Json | null | undefined,
  template?: MachineTemplate | null,
): MachineSettingChip[] {
  if (!settings || typeof settings !== "object") return [];

  const parsed = userMachineSettingsSchema.safeParse(settings);
  if (!parsed.success) return [];

  const templateAttrs = parseTemplateAttributes(template?.default_settings);
  const labelByKey = new Map(templateAttrs.map((a) => [a.key, a.label]));
  const chips: MachineSettingChip[] = [];

  for (const [key, value] of Object.entries(parsed.data)) {
    if (
      key === "custom_attributes" ||
      value === null ||
      value === undefined ||
      Array.isArray(value)
    ) {
      continue;
    }
    const formatted =
      typeof value === "boolean" ? (value ? "Yes" : "No") : String(value).trim();
    if (!formatted) continue;

    chips.push({
      key,
      label: labelByKey.get(key) ?? humanizeAttributeKey(key),
      value: formatted,
    });
  }

  if (Array.isArray(parsed.data.custom_attributes)) {
    for (const attr of parsed.data.custom_attributes) {
      const formatted =
        typeof attr.value === "boolean"
          ? attr.value
            ? "Yes"
            : "No"
          : String(attr.value).trim();
      if (!formatted) continue;
      chips.push({
        key: `custom:${attr.key}`,
        label: attr.label,
        value: formatted,
      });
    }
  }

  return chips;
}
