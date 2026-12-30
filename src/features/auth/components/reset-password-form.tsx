"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  updatePasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { PasswordField } from "@/features/auth/components/password-field";

const INITIAL_STATE: AuthActionState = { status: "idle" };

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    updatePasswordAction,
    INITIAL_STATE,
  );

  return (
    <Card className="w-full">
      <CardHeader>
        <h1 className="text-xl font-semibold tracking-tight">
          Choose a new password
        </h1>
        <CardDescription>
          Enter a new password for your Tact account.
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
            <Label htmlFor="new-password">New password</Label>
            <p id="new-password-hint" className="text-xs text-muted-foreground">
              At least 8 characters.
            </p>
            <PasswordField
              id="new-password"
              autoComplete="new-password"
              enterKeyHint="done"
              minLength={8}
              invalid={Boolean(state.fieldErrors?.password)}
              describedBy="new-password-hint"
            />
          </div>

          <Button
            type="submit"
            variant="forge"
            size="lg"
            className="w-full"
            disabled={pending}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>{pending ? "Updating..." : "Update password"}</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
