import { Suspense } from "react";
import type { Metadata } from "next";
import { RoutinesSkeleton } from "@/components/layout/page-skeletons";
import { RoutinesView } from "@/features/routines/components/routines-view";

export const metadata: Metadata = {
  title: "Routines",
};

export default function RoutinesPage() {
  return (
    <Suspense fallback={<RoutinesSkeleton />}>
      <RoutinesView />
    </Suspense>
  );
}
