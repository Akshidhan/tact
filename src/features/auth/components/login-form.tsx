"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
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
  signInWithPasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordField } from "@/features/auth/components/password-field";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function LoginForm({
  next = "/dashboard",
  callbackError,
}: {
  next?: string;
  callbackError?: boolean;
}) {
  const [state, action, pending] = useActionState(
    signInWithPasswordAction,
    INITIAL_STATE,
  );

  const errorBanner =
    state.status === "error"
      ? state.message
      : callbackError
        ? "Sign-in link expired or could not be verified. Please try again."
        : null;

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
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {errorBanner}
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
