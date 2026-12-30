import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
} from "@/lib/validations/auth";

describe("auth validation schemas", () => {
  it("validates sign-in credentials", () => {
    expect(
      signInSchema.safeParse({ email: "alex@example.com", password: "secret" })
        .success,
    ).toBe(true);
    expect(
      signInSchema.safeParse({ email: "not-an-email", password: "" }).success,
    ).toBe(false);
  });

  it("enforces minimum password length on sign-up and reset", () => {
    expect(
      signUpSchema.safeParse({
        displayName: "Alex",
        email: "alex@example.com",
        password: "short",
      }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({
        displayName: "   ",
        email: "alex@example.com",
        password: "strongpassword123",
      }),
    ).toMatchObject({
      success: true,
      data: { displayName: undefined },
    });
    expect(resetPasswordSchema.safeParse({ password: "1234567" }).success).toBe(
      false,
    );
    expect(
      forgotPasswordSchema.safeParse({ email: "alex@example.com" }).success,
    ).toBe(true);
  });

  it("blocks open-redirect URLs in sanitizeRedirectPath", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/settings?tab=plan")).toBe(
      "/settings?tab=plan",
    );
    expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath(null)).toBe("/dashboard");
  });
});
