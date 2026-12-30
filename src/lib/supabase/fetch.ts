import "server-only";
import { logger } from "@/lib/logger";

function extractSafeRequestMeta(
  input: RequestInfo | URL,
  init?: RequestInit,
): { method: string; path: string } {
  const method =
    init?.method ?? (input instanceof Request ? input.method : "GET");
  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  try {
    return {
      method: method.toUpperCase(),
      path: new URL(rawUrl).pathname,
    };
  } catch {
    return {
      method: method.toUpperCase(),
      path: "[invalid-url]",
    };
  }
}

/**
 * Wraps global `fetch` for server-side Supabase clients so network failures
 * (`error.cause`, socket/DNS/connect timeout codes) and 5xx gateway responses
 * are persisted to `logs/app.log` before `@supabase/auth-js` strips `cause`.
 */
export function createSupabaseServerFetch(
  baseFetch: typeof fetch = globalThis.fetch,
): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const startedAt = Date.now();
    const { method, path } = extractSafeRequestMeta(input, init);

    try {
      const response = await baseFetch(input, init);
      if (response.status >= 500) {
        await logger.warn("supabase.http_error", {
          method,
          path,
          status: response.status,
          durationMs: Date.now() - startedAt,
        });
      }
      return response;
    } catch (error) {
      await logger.error("supabase.fetch_failed", {
        method,
        path,
        durationMs: Date.now() - startedAt,
        error,
      });
      throw error;
    }
  };
}
