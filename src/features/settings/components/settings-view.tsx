"use client";

import { useState, type FormEvent } from "react";
import { Loader2, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { signOutAction } from "@/features/auth/actions";
import { getTrialDaysRemaining } from "@/features/dashboard/lib/week-schedule";
import { WeekdayPicker } from "@/features/onboarding/components/weekday-picker";
import {
  useProfile,
  useSubscription,
  useUpdateProfile,
} from "@/lib/queries/profile";
import { cn } from "@/lib/utils";
import {
  isSubscriptionActive,
  type WeightUnit,
} from "@/lib/validations/profile";

export function SettingsView() {
  const { data: profile, isPending } = useProfile();
  const { data: subscription } = useSubscription();
  const updateProfile = useUpdateProfile();
  const { theme, setTheme, systemTheme } = useTheme();

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [workoutDays, setWorkoutDays] = useState<number[] | null>(null);
  const [weightUnit, setWeightUnit] = useState<WeightUnit | null>(null);
  const [defaultRest, setDefaultRest] = useState<number | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);

  const resolvedName = displayName ?? profile?.display_name ?? "";
  const resolvedDays = workoutDays ?? profile?.workout_days ?? [];
  const resolvedUnit = weightUnit ?? profile?.weight_unit ?? "kg";
  const resolvedRest = defaultRest ?? profile?.default_rest ?? 90;
  const resolvedTimezone = timezone ?? profile?.timezone ?? "UTC";

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      await updateProfile.mutateAsync({
        display_name: resolvedName.trim() || undefined,
        workout_days: resolvedDays,
        weight_unit: resolvedUnit,
        default_rest: resolvedRest,
        timezone: resolvedTimezone.trim() || "UTC",
      });
      toast.success("Preferences updated.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save preferences.",
      );
    }
  }

  if (isPending) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }

  const activeAccess = isSubscriptionActive(subscription);
  const trialDays = getTrialDaysRemaining(subscription);

  const themeOptions = [
    { value: "dark", label: "Dark", icon: Moon },
    { value: "light", label: "Light", icon: Sun },
    {
      value: "system",
      label: systemTheme ? `System (${systemTheme})` : "System",
      icon: Monitor,
    },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Training preferences</h2>
          <CardDescription>
            Controls your weekly schedule ticks, weight units, and default rest
            timer.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSave} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-name">Display name</Label>
              <Input
                id="settings-name"
                name="displayName"
                type="text"
                autoComplete="name"
                maxLength={60}
                value={resolvedName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <WeekdayPicker
              value={resolvedDays}
              onChange={setWorkoutDays}
              idPrefix="settings-day"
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
                        "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-semibold uppercase tracking-wide transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.97] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                        active
                          ? "border-forge bg-forge/15 text-forge"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <input
                        type="radio"
                        name="settingsWeightUnit"
                        value={unit}
                        checked={active}
                        onChange={() => setWeightUnit(unit)}
                        className="sr-only"
                      />
                      <span>{unit}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-rest">Default rest (sec)</Label>
                <Input
                  id="settings-rest"
                  name="defaultRest"
                  type="text"
                  inputMode="numeric"
                  className="tabular-nums"
                  value={String(resolvedRest)}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    const parsed = digits ? Number.parseInt(digits, 10) : 0;
                    setDefaultRest(Math.min(600, Math.max(0, parsed)));
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-tz">Timezone (IANA)</Label>
                <Input
                  id="settings-tz"
                  name="timezone"
                  type="text"
                  spellCheck={false}
                  value={resolvedTimezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </div>
            </div>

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
                {updateProfile.isPending ? "Saving..." : "Save changes"}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Appearance</h2>
          <CardDescription>
            Tact defaults to high-contrast dark mode for gym visibility.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Color theme</legend>
            <div className="grid grid-cols-3 gap-2">
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const active = (theme ?? "dark") === option.value;
                return (
                  <label
                    key={option.value}
                    className={cn(
                      "flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.97] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                      active
                        ? "border-forge bg-forge/15 text-forge"
                        : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <input
                      type="radio"
                      name="appearanceTheme"
                      value={option.value}
                      checked={active}
                      onChange={() => setTheme(option.value)}
                      className="sr-only"
                    />
                    <Icon className="size-4" aria-hidden="true" />
                    <span className="truncate">{option.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Account &amp; Plan</h2>
        </CardHeader>

        <CardContent>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Email</span>
            <span className="truncate font-medium text-foreground">
              {profile?.email ?? "—"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Plan status</span>
            {subscription ? (
              activeAccess ? (
                subscription.status === "trialing" ? (
                  <Badge variant="forge" className="tabular-nums">
                    Free trial · {trialDays}d left
                  </Badge>
                ) : (
                  <Badge variant="success">
                    Active ({subscription.plan_type ?? "Pro"})
                  </Badge>
                )
              ) : (
                <Badge variant="destructive">Expired · Read-only</Badge>
              )
            ) : (
              <Badge variant="secondary">—</Badge>
            )}
          </div>

          <Separator />

          <form action={signOutAction}>
            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="w-full"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
