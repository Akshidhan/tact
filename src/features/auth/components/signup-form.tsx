"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  signUpWithPasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordField } from "@/features/auth/components/password-field";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function SignupForm() {
  const [state, action, pending] = useActionState(
    signUpWithPasswordAction,
    INITIAL_STATE,
  );
  const [resendState, resendAction, resendPending] = useActionState(
    resendConfirmationAction,
    INITIAL_STATE,
  );

  if (state.status === "success") {
    return (
      <Card className="w-full">
        <CardHeader>
          <div className="mb-1 inline-flex size-10 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">
            Confirm your email
          </h1>
          <CardDescription>{state.message}</CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Open the confirmation link in this same browser. Didn&apos;t receive
            it or did your email app expire it? Send another link below.
          </p>

          {resendState.status === "success" && resendState.message ? (
            <div
              role="status"
              className="rounded-lg border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm text-success"
            >
              {resendState.message}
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
        </CardContent>

        <CardFooter className="flex flex-col gap-2.5">
          {state.email ? (
            <form action={resendAction} className="w-full">
              <input type="hidden" name="email" value={state.email} />
              <Button
                type="submit"
                variant="secondary"
                size="lg"
                className="w-full"
                disabled={resendPending}
              >
                {resendPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <MailCheck className="size-4" aria-hidden="true" />
                )}
                <span>
                  {resendPending ? "Resending..." : "Resend confirmation email"}
                </span>
              </Button>
            </form>
          ) : null}

          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="mb-1">
          <Badge variant="forge">7-day free trial · No card required</Badge>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">
          Create your Tact account
        </h1>
        <CardDescription>
          Full access to machine configs, offline sessions, and Forge ranks.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {state.status === "error" && state.message ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {state.message}
          </div>
        ) : null}

        <form action={action} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-name">Display name</Label>
            <Input
              id="signup-name"
              name="displayName"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              maxLength={60}
              placeholder="Alex"
              aria-invalid={Boolean(state.fieldErrors?.displayName) || undefined}
              aria-describedby={
                state.fieldErrors?.displayName ? "signup-name-error" : undefined
              }
            />
            {state.fieldErrors?.displayName ? (
              <p id="signup-name-error" className="text-xs text-destructive">
                {state.fieldErrors.displayName[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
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
                state.fieldErrors?.email ? "signup-email-error" : undefined
              }
            />
            {state.fieldErrors?.email ? (
              <p id="signup-email-error" className="text-xs text-destructive">
                {state.fieldErrors.email[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="signup-password">Password</Label>
            <p id="signup-password-hint" className="text-xs text-muted-foreground">
              At least 8 characters.
            </p>
            <PasswordField
              id="signup-password"
              autoComplete="new-password"
              enterKeyHint="done"
              minLength={8}
              invalid={Boolean(state.fieldErrors?.password)}
              describedBy={
                state.fieldErrors?.password
                  ? "signup-password-hint signup-password-error"
                  : "signup-password-hint"
              }
            />
            {state.fieldErrors?.password ? (
              <p id="signup-password-error" className="text-xs text-destructive">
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
            <span>{pending ? "Creating account..." : "Create account"}</span>
          </Button>
        </form>

        <div className="relative flex items-center gap-3 py-1">
          <Separator className="flex-1" />
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            or
          </span>
          <Separator className="flex-1" />
        </div>

        <GoogleAuthButton label="Sign up with Google" />
      </CardContent>

      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>Already have an account?</span>
        <Link
          href="/login"
          className="font-medium text-forge underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
