"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WeekdayPicker } from "@/features/onboarding/components/weekday-picker";
import { useProfile, useUpdateProfile } from "@/lib/queries/profile";
import { cn } from "@/lib/utils";
import type { WeightUnit } from "@/lib/validations/profile";

const REST_PRESETS = [60, 90, 120, 180] as const;

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function OnboardingForm() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [workoutDays, setWorkoutDays] = useState<number[] | null>(null);
  const [weightUnit, setWeightUnit] = useState<WeightUnit | null>(null);
  const [defaultRest, setDefaultRest] = useState<number | null>(null);
  const [timezone] = useState<string>(detectTimezone);

  const resolvedName = displayName ?? profile?.display_name ?? "";
  const resolvedDays =
    workoutDays ??
    (profile && profile.workout_days.length > 0
      ? profile.workout_days
      : [1, 2, 4, 5]);
  const resolvedUnit = weightUnit ?? profile?.weight_unit ?? "kg";
  const resolvedRest = defaultRest ?? profile?.default_rest ?? 90;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await updateProfile.mutateAsync({
        display_name: resolvedName.trim() || undefined,
        workout_days: resolvedDays,
        weight_unit: resolvedUnit,
        default_rest: resolvedRest,
        timezone,
      });

      toast.success("Training schedule saved.");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save your setup. Please try again.",
      );
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-10 pt-safe pb-safe">
      <header className="flex items-center justify-between py-5">
        <div className="inline-flex items-center gap-2 text-base font-bold tracking-tight">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-forge text-forge-foreground">
            <Flame className="size-4" aria-hidden="true" />
          </span>
          <span>Tact</span>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Skip for now
        </Link>
      </header>

      <main className="flex flex-1 flex-col justify-center">
        <Card>
          <CardHeader>
            <h1 className="text-xl font-semibold tracking-tight">
              Set up your training week
            </h1>
            <CardDescription>
              Takes 15 seconds. You can adjust any of this in Settings anytime.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="onboarding-name">Display name</Label>
                <Input
                  id="onboarding-name"
                  name="displayName"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  maxLength={60}
                  value={resolvedName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How should we call you?"
                />
              </div>

              <WeekdayPicker
                value={resolvedDays}
                onChange={setWorkoutDays}
                idPrefix="onboarding-day"
              />

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium text-foreground">
                  Weight unit
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {(["kg", "lbs"] as const).map((unit) => {
                    const active = resolvedUnit === unit;
                    return (
                      <label
                        key={unit}
                        className={cn(
                          "flex min-h-12 cursor-pointer items-center justify-center rounded-lg border text-sm font-semibold uppercase tracking-wide transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.97] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                          active
                            ? "border-forge bg-forge/15 text-forge"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <input
                          type="radio"
                          name="weightUnit"
                          value={unit}
                          checked={active}
                          onChange={() => setWeightUnit(unit)}
                          className="sr-only"
                        />
                        <span>{unit === "kg" ? "Kilograms (kg)" : "Pounds (lbs)"}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium text-foreground">
                  Default rest timer (seconds)
                </legend>
                <div className="grid grid-cols-4 gap-2">
                  {REST_PRESETS.map((seconds) => {
                    const active = resolvedRest === seconds;
                    return (
                      <button
                        key={seconds}
                        type="button"
                        onClick={() => setDefaultRest(seconds)}
                        className={cn(
                          "min-h-11 rounded-lg border text-sm font-semibold tabular-nums transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          active
                            ? "border-forge bg-forge/15 text-forge"
                            : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {seconds}s
                      </button>
                    );
                  })}
                </div>
                <Input
                  id="onboarding-rest"
                  name="defaultRest"
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="done"
                  aria-label="Custom rest duration in seconds"
                  value={String(resolvedRest)}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    const parsed = digits ? Number.parseInt(digits, 10) : 0;
                    setDefaultRest(Math.min(600, Math.max(0, parsed)));
                  }}
                  className="tabular-nums"
                />
              </fieldset>

              <p className="text-xs text-muted-foreground">
                Timezone detected:{" "}
                <span className="font-mono text-foreground">{timezone}</span>
              </p>

              <Button
                type="submit"
                variant="forge"
                size="lg"
                className="w-full"
                disabled={updateProfile.isPending}
              >
                {updateProfile.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                <span>
                  {updateProfile.isPending
                    ? "Saving schedule..."
                    : "Start training"}
                </span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
