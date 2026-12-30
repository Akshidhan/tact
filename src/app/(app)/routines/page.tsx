import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Routines",
};

export default function RoutinesPlaceholderPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Routines</h1>
      <Card>
        <CardHeader>
          <div className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-forge">
            <ClipboardList className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold">Routine Builder (Phase 3)</h2>
          <CardDescription>
            Build weekly splits, attach custom exercises and rest timers, and
            assign routines to your planned training days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Your backend tables and TanStack Query hooks are ready for Phase 3.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
