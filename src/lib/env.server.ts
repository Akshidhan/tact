import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  CREEM_API_KEY: z.string().min(1).optional(),
  CREEM_WEBHOOK_SECRET: z.string().min(1).optional(),
  CREEM_PRODUCT_WEEKLY_ID: z.string().min(1).optional(),
  CREEM_PRODUCT_MONTHLY_ID: z.string().min(1).optional(),
  CREEM_PRODUCT_ANNUAL_ID: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function emptyToUndefined(value: string | undefined): string | undefined {
  return value && value.trim().length > 0 ? value : undefined;
}

export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    SUPABASE_SECRET_KEY: emptyToUndefined(process.env.SUPABASE_SECRET_KEY),
    CREEM_API_KEY: emptyToUndefined(process.env.CREEM_API_KEY),
    CREEM_WEBHOOK_SECRET: emptyToUndefined(process.env.CREEM_WEBHOOK_SECRET),
    CREEM_PRODUCT_WEEKLY_ID: emptyToUndefined(
      process.env.CREEM_PRODUCT_WEEKLY_ID,
    ),
    CREEM_PRODUCT_MONTHLY_ID: emptyToUndefined(
      process.env.CREEM_PRODUCT_MONTHLY_ID,
    ),
    CREEM_PRODUCT_ANNUAL_ID: emptyToUndefined(
      process.env.CREEM_PRODUCT_ANNUAL_ID,
    ),
  });
}
