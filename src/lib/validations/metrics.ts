import { z } from "zod";

export const createBodyMetricSchema = z
  .object({
    id: z.uuid().optional(),
    height_cm: z.number().positive().lt(300).nullable().optional(),
    weight_kg: z.number().positive().lt(500).nullable().optional(),
    recorded_at: z.iso.datetime().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((data) => data.height_cm != null || data.weight_kg != null, {
    message: "Provide at least height or weight.",
    path: ["weight_kg"],
  });

export type CreateBodyMetricInput = z.infer<typeof createBodyMetricSchema>;
