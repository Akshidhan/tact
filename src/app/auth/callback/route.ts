import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/validations/auth";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");
  const safeNext = sanitizeRedirectPath(requestedNext, "/dashboard");

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL("/login?error=auth_callback_failed", origin),
    );
  }

  // Preserve explicit password-recovery destinations cleanly.
  if (safeNext === "/auth/reset-password") {
    return NextResponse.redirect(new URL(safeNext, origin));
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
