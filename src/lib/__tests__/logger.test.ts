import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { logger, maskEmail } from "@/lib/logger";

describe("logger & sanitization", () => {
  it("masks email addresses safely for logs", () => {
    expect(maskEmail("alex@example.com")).toBe("a***@example.com");
    expect(maskEmail("a@b.com")).toBe("***");
    expect(maskEmail(null)).toBeNull();
  });

  it("redacts sensitive keys before writing log entries", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await logger.error("auth.test_event", {
      password: "super-secret-password",
      code: "oauth-code-123",
      code_verifier: "verifier-xyz",
      errorMessage: "Sample error",
    });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const serialized = String(errorSpy.mock.calls[0]?.[0] ?? "");
    const parsed = JSON.parse(serialized) as Record<string, unknown>;

    expect(parsed.level).toBe("error");
    expect(parsed.event).toBe("auth.test_event");
    expect(parsed.password).toBe("[REDACTED]");
    expect(parsed.code).toBe("[REDACTED]");
    expect(parsed.code_verifier).toBe("[REDACTED]");
    expect(parsed.errorMessage).toBe("Sample error");

    errorSpy.mockRestore();
  });

  it("serializes nested Error causes, network fields, and AggregateError lists", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const rootCause = Object.assign(new Error("connect ETIMEDOUT"), {
      code: "ETIMEDOUT",
      errno: -110,
      syscall: "connect",
      port: 443,
    });
    const aggregate = new AggregateError([rootCause], "All attempts failed");
    const wrapper = Object.assign(new Error("fetch failed", { cause: aggregate }), {
      status: 0,
    });

    await logger.error("auth.network_test", { error: wrapper });

    const serialized = String(errorSpy.mock.calls[0]?.[0] ?? "");
    const parsed = JSON.parse(serialized) as {
      error: {
        message: string;
        status: number;
        cause: {
          name: string;
          errors: Array<{ code: string; errno: number; syscall: string; port: number }>;
        };
      };
    };

    expect(parsed.error.message).toBe("fetch failed");
    expect(parsed.error.status).toBe(0);
    expect(parsed.error.cause.name).toBe("AggregateError");
    expect(parsed.error.cause.errors[0]?.code).toBe("ETIMEDOUT");
    expect(parsed.error.cause.errors[0]?.syscall).toBe("connect");
    expect(parsed.error.cause.errors[0]?.port).toBe(443);

    errorSpy.mockRestore();
  });
});
