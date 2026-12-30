import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createSupabaseServerFetch } from "@/lib/supabase/fetch";

describe("createSupabaseServerFetch", () => {
  it("logs underlying fetch cause and strips query strings before rethrowing", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = Object.assign(new Error("Connect Timeout Error"), {
      code: "UND_ERR_CONNECT_TIMEOUT",
    });
    const failingFetch = vi.fn().mockRejectedValue(
      new TypeError("fetch failed", { cause }),
    );

    const wrappedFetch = createSupabaseServerFetch(
      failingFetch as unknown as typeof fetch,
    );

    await expect(
      wrappedFetch("https://example.supabase.co/auth/v1/signup?token_hash=secret", {
        method: "POST",
      }),
    ).rejects.toThrow("fetch failed");

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const serialized = String(errorSpy.mock.calls[0]?.[0] ?? "");
    expect(serialized).not.toContain("secret");
    expect(serialized).not.toContain("example.supabase.co");

    const parsed = JSON.parse(serialized) as {
      event: string;
      method: string;
      path: string;
      error: { cause: { code: string } };
    };
    expect(parsed.event).toBe("supabase.fetch_failed");
    expect(parsed.method).toBe("POST");
    expect(parsed.path).toBe("/auth/v1/signup");
    expect(parsed.error.cause.code).toBe("UND_ERR_CONNECT_TIMEOUT");

    errorSpy.mockRestore();
  });

  it("logs 5xx gateway responses without failing the return value", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const slowGatewayFetch = vi
      .fn()
      .mockResolvedValue(new Response("Gateway Timeout", { status: 504 }));

    const wrappedFetch = createSupabaseServerFetch(
      slowGatewayFetch as unknown as typeof fetch,
    );
    const response = await wrappedFetch("https://example.supabase.co/auth/v1/signup", {
      method: "POST",
    });

    expect(response.status).toBe(504);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(String(warnSpy.mock.calls[0]?.[0] ?? "")) as {
      event: string;
      status: number;
      path: string;
    };
    expect(parsed.event).toBe("supabase.http_error");
    expect(parsed.status).toBe(504);
    expect(parsed.path).toBe("/auth/v1/signup");

    warnSpy.mockRestore();
  });
});
