import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LoginForm,
  type AuthCallbackErrorType,
} from "@/features/auth/components/login-form";
import { sanitizeRedirectPath } from "@/lib/validations/auth";

export const metadata: Metadata = {
  title: "Sign in",
};

function parseCallbackError(
  raw: string | string[] | undefined,
): AuthCallbackErrorType | null {
  if (
    raw === "link_expired" ||
    raw === "pkce_missing" ||
    raw === "auth_callback_failed"
  ) {
    return raw;
  }
  return null;
}

async function LoginContent({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : undefined;
  const callbackError = parseCallbackError(params.error);

  return (
    <LoginForm
      next={sanitizeRedirectPath(rawNext, "/dashboard")}
      callbackError={callbackError}
    />
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<Skeleton className="h-[440px] w-full rounded-xl" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
