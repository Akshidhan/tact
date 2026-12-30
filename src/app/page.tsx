import Link from "next/link";
import {
  ArrowRight,
  Flame,
  SlidersHorizontal,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PILLARS = [
  {
    icon: WifiOff,
    title: "Offline-First Sessions",
    description:
      "Log sets in <100ms in basement gyms with zero signal. Syncs automatically when back online.",
  },
  {
    icon: SlidersHorizontal,
    title: "Pinned Machine Configs",
    description:
      "Save seat height, thigh pad, and custom pin settings right beside your previous weights.",
  },
  {
    icon: Flame,
    title: "Forge Streaks & Ranks",
    description:
      "Check off scheduled workout days to climb from Raw Iron to Obsidian without social bloat.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background pt-safe pb-safe">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-4 py-5">
        <div className="inline-flex items-center gap-2 text-base font-bold tracking-tight">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-forge text-forge-foreground">
            <Flame className="size-4" aria-hidden="true" />
          </span>
          <span>Tact</span>
        </div>

        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-between gap-10 px-4 pb-10 pt-6">
        <section className="flex flex-col gap-5">
          <div>
            <Badge variant="forge">Offline-First Gym PWA · 7-Day Free Trial</Badge>
          </div>

          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-foreground">
            Train one-handed. Remember every pin.
          </h1>

          <p className="text-base leading-relaxed text-muted-foreground">
            Zero-friction workout logging, saved machine setups, optional rest
            timers, and weekly consistency streaks built for the gym floor.
          </p>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="forge" size="lg" className="w-full sm:flex-1">
              <Link href="/signup">
                <span>Start 7-day free trial</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>

            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </section>

        <section aria-label="Core features" className="flex flex-col gap-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex items-start gap-3.5 rounded-xl border border-border/80 bg-card/70 p-4"
              >
                <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-forge/12 text-forge">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-semibold text-foreground">
                    {pillar.title}
                  </h2>
                  <p className="text-sm leading-snug text-muted-foreground">
                    {pillar.description}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
