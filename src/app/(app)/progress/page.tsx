import type { Metadata } from "next";
import { TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Progress",
};

export default function ProgressPlaceholderPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
      <Card>
        <CardHeader>
          <div className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-forge">
            <TrendingUp className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold">
            History, Body Metrics &amp; Leaderboard (Phases 4–5)
          </h2>
          <CardDescription>
            Searchable full workout history, height/weight trend charts, and
            opt-in consistency leaderboards will live here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Recharts, body metrics queries, and the leaderboard view are wired.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
