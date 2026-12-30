import { z } from "zod";
import { logger } from "@/lib/logger";

const clientLogSchema = z.object({
  level: z.enum(["warn", "error"]).default("error"),
  event: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9._-]+$/i),
  meta: z
    .record(
      z.string().max(40),
      z.union([z.string().max(300), z.number(), z.boolean(), z.null()]),
    )
    .optional(),
});

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const parsed = clientLogSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ ok: false }, { status: 400 });
    }

    const logFn = parsed.data.level === "warn" ? logger.warn : logger.error;
    await logFn(`client.${parsed.data.event}`, {
      source: "client",
      ...(parsed.data.meta ?? {}),
    });

    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
}
