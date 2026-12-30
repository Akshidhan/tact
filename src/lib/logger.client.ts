"use client";

export async function reportClientLog(params: {
  level?: "warn" | "error";
  event: string;
  meta?: Record<string, string | number | boolean | null>;
}): Promise<void> {
  try {
    await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        level: params.level ?? "error",
        event: params.event,
        meta: params.meta,
      }),
      keepalive: true,
    });
  } catch {
    // Logging must never break user interaction.
  }
}
