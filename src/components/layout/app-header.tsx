"use client";

import { Suspense } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getTrialDaysRemaining } from "@/features/dashboard/lib/week-schedule";
import { useSubscription } from "@/lib/queries/profile";
import { isSubscriptionActive } from "@/lib/validations/profile";

function SubscriptionStatusPill() {
  const { data: subscription } = useSubscription();

  if (!subscription) return null;

  const active = isSubscriptionActive(subscription);
  if (!active) {
    return <Badge variant="destructive">Read-only</Badge>;
  }

  if (subscription.status === "trialing") {
    const days = getTrialDaysRemaining(subscription);
    return (
      <Badge variant="forge" className="tabular-nums">
        {days}d trial left
      </Badge>
    );
  }

  return null;
}

export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-14 w-full max-w-lg items-center justify-between px-4">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg text-base font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-forge text-forge-foreground">
            <Flame className="size-4" aria-hidden="true" />
          </span>
          <span>Tact</span>
        </Link>

        <Suspense fallback={null}>
          <SubscriptionStatusPill />
        </Suspense>
      </div>
    </header>
  );
}
