import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/validations/auth";

const ALLOWED_OTP_TYPES = new Set<string>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function mapAuthErrorCode(error: {
  name?: string;
  code?: string;
  message?: string;
}): "link_expired" | "pkce_missing" | "auth_callback_failed" {
  const code = (error.code ?? "").toLowerCase();
  const name = (error.name ?? "").toLowerCase();
  const message = (error.message ?? "").toLowerCase();

  if (
    code.includes("pkce") ||
    code === "flow_state_not_found" ||
    name.includes("pkce") ||
    message.includes("code verifier")
  ) {
    return "pkce_missing";
  }

  if (
    code === "otp_expired" ||
    code === "otp_disabled" ||
    message.includes("expired") ||
    message.includes("invalid")
  ) {
    return "link_expired";
  }

  return "auth_callback_failed";
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const flowId = searchParams.get("flow_id");
  const errorParam = searchParams.get("error");
  const errorCodeParam = searchParams.get("error_code");
  const errorDescriptionParam = searchParams.get("error_description");
  const requestedNext = searchParams.get("next");
  const safeNext = sanitizeRedirectPath(requestedNext, "/dashboard");

  const pkceCookieNames = request.cookies
    .getAll()
    .map((cookie) => cookie.name)
    .filter((name) => name.includes("code-verifier"));

  if (errorParam || errorCodeParam) {
    const mappedError =
      errorCodeParam === "otp_expired"
        ? "link_expired"
        : "auth_callback_failed";

    await logger.warn("auth.callback.provider_error", {
      host: request.headers.get("host"),
      error: errorParam,
      errorCode: errorCodeParam,
      errorDescription: errorDescriptionParam,
      mappedError,
      pkceCookieCount: pkceCookieNames.length,
    });

    return NextResponse.redirect(new URL(`/login?error=${mappedError}`, origin));
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    await logger.error("auth.callback.client_init_failed", { error: err });
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
  }

  if (tokenHash && otpType && ALLOWED_OTP_TYPES.has(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType as EmailOtpType,
    });

    if (error) {
      const mappedError = mapAuthErrorCode(error);
      await logger.error("auth.callback.verify_otp_failed", {
        host: request.headers.get("host"),
        otpType,
        mappedError,
        errorName: error.name,
        errorCode: error.code,
        errorStatus: error.status,
        errorMessage: error.message,
      });
      return NextResponse.redirect(
        new URL(`/login?error=${mappedError}`, origin),
      );
    }

    await logger.info("auth.callback.verify_otp_success", {
      otpType,
      safeNext,
    });

    if (otpType === "recovery" || safeNext === "/auth/reset-password") {
      return NextResponse.redirect(new URL("/auth/reset-password", origin));
    }
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      const mappedError = mapAuthErrorCode(error);
      await logger.error("auth.callback.pkce_exchange_failed", {
        host: request.headers.get("host"),
        origin,
        hasFlowId: Boolean(flowId),
        pkceCookieCount: pkceCookieNames.length,
        pkceCookieNames,
        mappedError,
        errorName: error.name,
        errorCode: error.code,
        errorStatus: error.status,
        errorMessage: error.message,
      });
      return NextResponse.redirect(
        new URL(`/login?error=${mappedError}`, origin),
      );
    }

    await logger.info("auth.callback.pkce_exchange_success", {
      userId: data.user?.id ?? null,
      safeNext,
    });

    if (safeNext === "/auth/reset-password") {
      return NextResponse.redirect(new URL("/auth/reset-password", origin));
    }
  } else {
    await logger.warn("auth.callback.missing_params", {
      host: request.headers.get("host"),
      queryKeys: Array.from(searchParams.keys()),
      pkceCookieCount: pkceCookieNames.length,
    });
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
  }

  // Route brand-new users with no planned workout days to onboarding first.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("workout_days")
      .eq("id", user.id)
      .maybeSingle();

    if (profile && profile.workout_days.length === 0) {
      return NextResponse.redirect(new URL("/onboarding", origin));
    }
  }

  return NextResponse.redirect(new URL(safeNext, origin));
}
