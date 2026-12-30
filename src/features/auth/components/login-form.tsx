"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  resendConfirmationAction,
  signInWithPasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordField } from "@/features/auth/components/password-field";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export type AuthCallbackErrorType =
  | "link_expired"
  | "pkce_missing"
  | "auth_callback_failed";

function getCallbackErrorMessage(
  errorType?: AuthCallbackErrorType | null,
): string | null {
  switch (errorType) {
    case "link_expired":
      return "That confirmation link has expired or was already used (email apps sometimes pre-scan links). Try signing in below, or resend a fresh confirmation email.";
    case "pkce_missing":
      return "That link was opened in a different browser or tab than where you signed up. Sign in with your email and password below, or resend a fresh link from this browser.";
    case "auth_callback_failed":
      return "We couldn't verify that link automatically. Try signing in below or resend a fresh confirmation email.";
    default:
      return null;
  }
}

export function LoginForm({
  next = "/dashboard",
  callbackError,
}: {
  next?: string;
  callbackError?: AuthCallbackErrorType | null;
}) {
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState(
    signInWithPasswordAction,
    INITIAL_STATE,
  );
  const [resendState, resendAction, resendPending] = useActionState(
    resendConfirmationAction,
    INITIAL_STATE,
  );

  const errorBanner =
    state.status === "error"
      ? state.message
      : getCallbackErrorMessage(callbackError);

  const showResendPrompt = Boolean(callbackError || state.email);

  return (
    <Card className="w-full">
      <CardHeader>
        <h1 className="text-xl font-semibold tracking-tight">Sign in to Tact</h1>
        <CardDescription>
          Pick up right where your last session left off.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {errorBanner ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            <p>{errorBanner}</p>
            {showResendPrompt ? (
              <form action={resendAction} className="flex flex-wrap items-center gap-2">
                <input
                  type="hidden"
                  name="email"
                  value={email || state.email || ""}
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={resendPending}
                  className="border-destructive/40 text-foreground"
                >
                  {resendPending ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <MailCheck className="size-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {resendPending
                      ? "Sending..."
                      : "Resend confirmation email"}
                  </span>
                </Button>
              </form>
            ) : null}
          </div>
        ) : null}

        {resendState.status === "success" && resendState.message ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm text-success"
          >
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{resendState.message}</span>
          </div>
        ) : null}

        {resendState.status === "error" && resendState.message ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {resendState.message}
          </div>
        ) : null}

        <form action={action} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="next" value={next} />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-invalid={Boolean(state.fieldErrors?.email) || undefined}
              aria-describedby={
                state.fieldErrors?.email ? "login-email-error" : undefined
              }
            />
            {state.fieldErrors?.email ? (
              <p id="login-email-error" className="text-xs text-destructive">
                {state.fieldErrors.email[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordField
              id="login-password"
              autoComplete="current-password"
              enterKeyHint="done"
              invalid={Boolean(state.fieldErrors?.password)}
              describedBy={
                state.fieldErrors?.password ? "login-password-error" : undefined
              }
            />
            {state.fieldErrors?.password ? (
              <p id="login-password-error" className="text-xs text-destructive">
                {state.fieldErrors.password[0]}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="forge"
            size="lg"
            className="mt-1 w-full"
            disabled={pending}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>{pending ? "Signing in..." : "Sign in"}</span>
          </Button>
        </form>

        <div className="relative flex items-center gap-3 py-1">
          <Separator className="flex-1" />
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            or
          </span>
          <Separator className="flex-1" />
        </div>

        <GoogleAuthButton next={next} />
      </CardContent>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>New to Tact?</span>
        <Link
          href="/signup"
          className="font-medium text-forge underline-offset-4 hover:underline"
        >
          Start 7-day free trial
        </Link>
      </CardFooter>
    </Card>
  );
}
