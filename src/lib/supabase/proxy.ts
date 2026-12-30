import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerFetch } from "@/lib/supabase/fetch";
import type { Database } from "@/types/database";

const PROTECTED_APP_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/routines",
  "/machines",
  "/progress",
  "/settings",
  "/workouts",
] as const;

const GUEST_ONLY_PATHS = ["/", "/login", "/signup", "/forgot-password"] as const;

function matchesPrefix(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function updateSession(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabasePublishableKey,
    {
      global: {
        fetch: createSupabaseServerFetch(),
      },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // Validates JWT claims and refreshes expired auth cookies via @supabase/ssr.
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  // Redirect unauthenticated visitors from protected app routes to /login.
  if (matchesPrefix(pathname, PROTECTED_APP_PREFIXES) && !isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    const nextPath = `${pathname}${search}`;
    if (nextPath !== "/dashboard") {
      loginUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Redirect signed-in users away from guest-only pages straight into the app.
  if (
    isAuthenticated &&
    GUEST_ONLY_PATHS.some((guestPath) => pathname === guestPath)
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Defense-in-depth gate for /admin/* routes (also re-verified via requireAdmin()).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL("/login?next=/admin", request.url));
    }

    const { data: isAdmin, error } = await supabase.rpc(
      "is_current_user_admin",
    );

    if (error || !isAdmin) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return supabaseResponse;
}
