import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

export type LogLevel = "info" | "warn" | "error";

const REDACTED_KEY_PATTERN =
  /^(password|pass|token|access_token|refresh_token|fcm_token|code|code_verifier|secret|authorization|cookie|apikey|api_key)$/i;

const MAX_STRING_LENGTH = 500;
const MAX_DEPTH = 4;

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}…`
      : value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (value instanceof Error) {
    const extra = value as Error & {
      code?: unknown;
      errno?: unknown;
      syscall?: unknown;
      address?: unknown;
      port?: unknown;
      status?: unknown;
      cause?: unknown;
      errors?: unknown;
    };
    const stackLines = value.stack
      ?.split("\n")
      .slice(0, 6)
      .map((line) => line.trim())
      .join(" | ");

    return {
      name: value.name,
      message: sanitizeValue(value.message, depth + 1),
      ...(extra.code !== undefined ? { code: String(extra.code) } : {}),
      ...(extra.errno !== undefined ? { errno: Number(extra.errno) } : {}),
      ...(extra.syscall !== undefined
        ? { syscall: String(extra.syscall) }
        : {}),
      ...(extra.address !== undefined
        ? { address: String(extra.address) }
        : {}),
      ...(extra.port !== undefined ? { port: Number(extra.port) } : {}),
      ...(extra.status !== undefined ? { status: Number(extra.status) } : {}),
      ...(extra.cause !== undefined
        ? { cause: sanitizeValue(extra.cause, depth + 1) }
        : {}),
      ...(Array.isArray(extra.errors)
        ? { errors: sanitizeValue(extra.errors, depth + 1) }
        : {}),
      ...(stackLines ? { stack: sanitizeValue(stackLines, depth + 1) } : {}),
    };
  }

  if (depth >= MAX_DEPTH) {
    return "[Truncated]";
  }

  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const sanitized: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(
      value as Record<string, unknown>,
    ).slice(0, 30)) {
      if (REDACTED_KEY_PATTERN.test(key)) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = sanitizeValue(entry, depth + 1);
      }
    }
    return sanitized;
  }

  return String(value);
}

export function maskEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 1) return "***";
  return `${trimmed[0]}***${trimmed.slice(atIndex)}`;
}

function resolveLogFilePath(): string {
  const fileName = path.basename(
    process.env.LOG_FILE_NAME?.trim() || "app.log",
  );
  return path.join(/*turbopackIgnore: true*/ process.cwd(), "logs", fileName);
}

async function persistLogLine(line: string): Promise<void> {
  if (process.env.NODE_ENV === "test") {
    return;
  }

  try {
    const filePath = resolveLogFilePath();
    await mkdir(path.dirname(filePath), { recursive: true });
    await appendFile(filePath, `${line}\n`, "utf8");
  } catch {
    // Ignore filesystem errors on read-only serverless runtimes (e.g., Vercel).
  }
}

async function writeLog(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>,
): Promise<void> {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...(meta ? (sanitizeValue(meta) as Record<string, unknown>) : {}),
  };

  const line = JSON.stringify(entry);

  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else if (process.env.NODE_ENV !== "production") {
    console.info(line);
  }

  await persistLogLine(line);
}

export const logger = {
  info: (event: string, meta?: Record<string, unknown>) =>
    writeLog("info", event, meta),
  warn: (event: string, meta?: Record<string, unknown>) =>
    writeLog("warn", event, meta),
  error: (event: string, meta?: Record<string, unknown>) =>
    writeLog("error", event, meta),
};
