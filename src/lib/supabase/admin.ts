import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

/**
 * Server-only privileged Supabase client using SUPABASE_SECRET_KEY.
 * Use strictly after verifying authorization (e.g., requireAdmin() or verified webhook signature).
 */
export function createAdminClient() {
  const { NEXT_PUBLIC_SUPABASE_URL } = getPublicEnv();
  const { SUPABASE_SECRET_KEY } = getServerEnv();

  if (!NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.",
    );
  }

  return createSupabaseClient<Database>(
    NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SECRET_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}

/**
 * Defense-in-depth admin guard for (admin) Server Components and Server Actions.
 * Verifies live membership in private.admin_users via RPC (instant revocation).
 */
export async function requireAdmin(): Promise<{ userId: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/");
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc(
    "is_current_user_admin",
  );

  if (adminError || !isAdmin) {
    redirect("/");
  }

  return { userId: user.id };
}
