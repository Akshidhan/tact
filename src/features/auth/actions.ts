"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { logger, maskEmail } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
} from "@/lib/validations/auth";

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
  email?: string;
};

async function getRequestOrigin(): Promise<string> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto =
    headerStore.get("x-forwarded-proto") ??
    (host?.startsWith("localhost") || host?.startsWith("127.0.0.1")
      ? "http"
      : "https");

  if (host) {
    return `${proto}://${host}`;
  }

  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function signInWithPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: getString(formData, "email"),
    password: getString(formData, "password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const requestedNext = sanitizeRedirectPath(
    getString(formData, "next"),
    "/dashboard",
  );

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    await logger.error("auth.signin.client_init_failed", { error: err });
    return {
      status: "error",
      message: "Supabase is not configured yet. Add credentials to .env.local.",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    await logger.warn("auth.signin.failed", {
      email: maskEmail(parsed.data.email),
      error,
    });

    if (error.code === "email_not_confirmed") {
      return {
        status: "error",
        message:
          "Your email is not confirmed yet. Click below to resend a confirmation link.",
        email: parsed.data.email,
      };
    }

    return {
      status: "error",
      message: "Invalid email or password. Please try again.",
      email: parsed.data.email,
    };
  }

  await logger.info("auth.signin.success", {
    userId: data.user?.id ?? null,
  });

  if (data.user) {
    const { data: profile } = await supabase
      .from("users")
      .select("workout_days")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile && profile.workout_days.length === 0) {
      redirect("/onboarding");
    }
  }

  redirect(requestedNext);
}

export async function signUpWithPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    displayName: getString(formData, "displayName"),
    email: getString(formData, "email"),
    password: getString(formData, "password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    await logger.error("auth.signup.client_init_failed", { error: err });
    return {
      status: "error",
      message: "Supabase is not configured yet. Add credentials to .env.local.",
    };
  }

  const origin = await getRequestOrigin();
  const emailRedirectTo = `${origin}/auth/callback`;

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: parsed.data.displayName
        ? { display_name: parsed.data.displayName }
        : undefined,
      emailRedirectTo,
    },
  });

  if (error) {
    await logger.error("auth.signup.failed", {
      email: maskEmail(parsed.data.email),
      emailRedirectTo,
      error,
    });
    return {
      status: "error",
      message: error.message || "Unable to create your account right now.",
    };
  }

  await logger.info("auth.signup.success", {
    userId: data.user?.id ?? null,
    hasSession: Boolean(data.session),
    emailRedirectTo,
  });

  if (data.session) {
    redirect("/onboarding");
  }

  return {
    status: "success",
    message:
      "Check your inbox for a confirmation link to activate your 7-day free trial.",
    email: parsed.data.email,
  };
}

export async function resendConfirmationAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: getString(formData, "email"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter your email address first so we know where to send it.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    await logger.error("auth.resend_confirmation.client_init_failed", {
      error: err,
    });
    return {
      status: "error",
      message: "Supabase is not configured yet. Add credentials to .env.local.",
    };
  }

  const origin = await getRequestOrigin();
  const emailRedirectTo = `${origin}/auth/callback`;

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo },
  });

  if (error) {
    await logger.warn("auth.resend_confirmation.failed", {
      email: maskEmail(parsed.data.email),
      emailRedirectTo,
      error,
    });
    return {
      status: "error",
      message:
        error.message ||
        "Could not resend confirmation link. Wait a moment and try again.",
      email: parsed.data.email,
    };
  }

  await logger.info("auth.resend_confirmation.sent", {
    email: maskEmail(parsed.data.email),
    emailRedirectTo,
  });

  return {
    status: "success",
    message:
      "Fresh confirmation link sent. Open it in this same browser to sign right in.",
    email: parsed.data.email,
  };
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: getString(formData, "email"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter a valid email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    await logger.error("auth.forgot_password.client_init_failed", {
      error: err,
    });
    return {
      status: "error",
      message: "Supabase is not configured yet. Add credentials to .env.local.",
    };
  }

  const origin = await getRequestOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
    },
  );

  if (error) {
    await logger.warn("auth.forgot_password.failed", {
      email: maskEmail(parsed.data.email),
      errorCode: error.code,
      errorMessage: error.message,
    });
  } else {
    await logger.info("auth.forgot_password.requested", {
      email: maskEmail(parsed.data.email),
    });
  }

  // Always return a generic response to avoid revealing account existence.
  return {
    status: "success",
    message:
      "If an account exists for that email, we sent a password reset link.",
  };
}

export async function updatePasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: getString(formData, "password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Password must be at least 8 characters long.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    await logger.error("auth.reset_password.client_init_failed", {
      error: err,
    });
    return {
      status: "error",
      message: "Supabase is not configured yet. Add credentials to .env.local.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    await logger.error("auth.reset_password.failed", {
      errorCode: error.code,
      errorMessage: error.message,
    });
    return {
      status: "error",
      message:
        error.message ||
        "Your reset link may have expired. Request a new password reset.",
    };
  }

  await logger.info("auth.reset_password.success");
  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    await logger.info("auth.signout.success");
  } catch (err) {
    await logger.warn("auth.signout.ignored_error", { error: err });
  }

  redirect("/login");
}
