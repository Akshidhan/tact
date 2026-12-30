"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reportClientLog } from "@/lib/logger.client";
import { createClient } from "@/lib/supabase/client";

export function GoogleAuthButton({
  next = "/dashboard",
  label = "Continue with Google",
}: {
  next?: string;
  label?: string;
}) {
  const [isPending, setIsPending] = useState(false);

  async function handleGoogleAuth() {
    setIsPending(true);
    try {
      const supabase = createClient();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      if (next && next !== "/dashboard") {
        callbackUrl.searchParams.set("next", next);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (error) {
        void reportClientLog({
          event: "auth.google_oauth_failed",
          meta: { code: error.code ?? null, message: error.message },
        });
        toast.error(error.message || "Google sign-in failed.");
        setIsPending(false);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Google sign-in is unavailable.";
      void reportClientLog({
        event: "auth.google_oauth_exception",
        meta: { message },
      });
      toast.error(message);
      setIsPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      onClick={handleGoogleAuth}
      disabled={isPending}
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.74 4.34-5.27 4.34-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.2 14.69 3.3 12.17 3.3 7.1 3.3 3 7.4 3 12.57s4.1 9.27 9.17 9.27c5.3 0 8.81-3.72 8.81-8.96 0-.6-.06-1.06-.14-1.78Z"
          />
        </svg>
      )}
      <span>{label}</span>
    </Button>
  );
}
