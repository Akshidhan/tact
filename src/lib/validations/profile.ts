import { z } from "zod";
import { isoWeekdayArraySchema } from "@/lib/validations/routine";

export const WEIGHT_UNITS = ["kg", "lbs"] as const;
export const weightUnitSchema = z.enum(WEIGHT_UNITS);
export type WeightUnit = z.infer<typeof weightUnitSchema>;

export const MEASURE_DAYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const;
export const measureDaySchema = z.enum(MEASURE_DAYS);
export type MeasureDay = z.infer<typeof measureDaySchema>;

const sqlTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid HH:MM time");

export const updateProfileSchema = z.object({
  display_name: z.string().trim().min(1).max(60).optional(),
  weight_unit: weightUnitSchema.optional(),
  default_rest: z.number().int().min(0).max(600).optional(),
  workout_days: isoWeekdayArraySchema.optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updateNotificationPrefsSchema = z.object({
  fcm_token: z.string().trim().min(1).nullable().optional(),
  workout_reminders_enabled: z.boolean().optional(),
  workout_time: sqlTimeSchema.nullable().optional(),
  hydration_enabled: z.boolean().optional(),
  hydration_int_hr: z.number().int().min(1).max(12).optional(),
  measure_reminders_enabled: z.boolean().optional(),
  measure_day: measureDaySchema.nullable().optional(),
  quotes_enabled: z.boolean().optional(),
  quiet_hours_start: sqlTimeSchema.nullable().optional(),
  quiet_hours_end: sqlTimeSchema.nullable().optional(),
});

export type UpdateNotificationPrefsInput = z.infer<
  typeof updateNotificationPrefsSchema
>;

export const FORGE_TIERS = [
  { level: 1, name: "Raw Iron", minXp: 0, nextXp: 500 },
  { level: 2, name: "Tempered Steel", minXp: 500, nextXp: 2000 },
  { level: 3, name: "Forged Titanium", minXp: 2000, nextXp: 5000 },
  { level: 4, name: "Obsidian", minXp: 5000, nextXp: null },
] as const;

export type ForgeTier = (typeof FORGE_TIERS)[number];

export function getForgeTier(xpPoints: number): ForgeTier {
  const safeXp = Math.max(0, xpPoints);
  if (safeXp >= 5000) return FORGE_TIERS[3];
  if (safeXp >= 2000) return FORGE_TIERS[2];
  if (safeXp >= 500) return FORGE_TIERS[1];
  return FORGE_TIERS[0];
}

export function isSubscriptionActive(
  subscription: {
    status: string;
    trial_ends_at: string;
  } | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!subscription) return false;
  if (subscription.status === "active") return true;
  if (subscription.status === "trialing") {
    return new Date(subscription.trial_ends_at).getTime() > now.getTime();
  }
  return false;
}
