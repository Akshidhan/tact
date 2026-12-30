import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Machines",
};

export default function MachinesPlaceholderPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Machine Configs</h1>
      <Card>
        <CardHeader>
          <div className="mb-1 inline-flex size-10 items-center justify-center rounded-lg bg-secondary text-forge">
            <SlidersHorizontal className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold">
            Machine Setup Memory (Phase 3)
          </h2>
          <CardDescription>
            Instantiate from 15 global gym machine templates or create custom
            JSONB pin, seat, and grip configurations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Predefined templates and JSONB schemas are seeded and ready.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
