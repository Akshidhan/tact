import { z } from "zod";

export const MACHINE_CATEGORIES = [
  "chest",
  "back",
  "legs",
  "shoulders",
  "arms",
  "core",
  "cardio",
  "cable",
  "free_weights",
  "other",
] as const;

export const machineCategorySchema = z.enum(MACHINE_CATEGORIES);
export type MachineCategory = z.infer<typeof machineCategorySchema>;

// SRS Section 7.1 — MACHINE_TEMPLATES.default_settings blueprint
export const machineTemplateAttributeSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_]+$/, "Attribute key must use lowercase letters, numbers, or underscores"),
  label: z.string().trim().min(1).max(80),
  type: z.enum(["number", "text", "boolean"]),
  default: z.union([z.string(), z.number(), z.boolean()]).default(""),
});

export const machineTemplateDefaultSettingsSchema = z.object({
  attributes: z.array(machineTemplateAttributeSchema).default([]),
});

export type MachineTemplateAttribute = z.infer<
  typeof machineTemplateAttributeSchema
>;
export type MachineTemplateDefaultSettings = z.infer<
  typeof machineTemplateDefaultSettingsSchema
>;

// SRS Section 7.2 — USER_MACHINES.settings saved values + custom_attributes
export const customMachineAttributeSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9_]+$/, "Attribute key must use lowercase letters, numbers, or underscores"),
  label: z.string().trim().min(1).max(80),
  value: z.union([z.string(), z.number(), z.boolean()]),
});

export const userMachineSettingsSchema = z
  .object({
    custom_attributes: z.array(customMachineAttributeSchema).optional(),
  })
  .catchall(
    z.union([
      z.string(),
      z.number(),
      z.boolean(),
      z.null(),
      z.array(customMachineAttributeSchema),
    ]),
  );

export type CustomMachineAttribute = z.infer<
  typeof customMachineAttributeSchema
>;
export type UserMachineSettings = z.infer<typeof userMachineSettingsSchema>;

export const upsertUserMachineSchema = z.object({
  id: z.uuid().optional(),
  template_id: z.uuid().nullable().optional(),
  custom_name: z.string().trim().min(1, "Machine name is required").max(100),
  settings: userMachineSettingsSchema.default({}),
  notes: z.string().trim().max(500).nullable().optional(),
  photo_url: z.url().nullable().optional(),
});

export type UpsertUserMachineInput = z.infer<typeof upsertUserMachineSchema>;
