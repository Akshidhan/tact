import { Suspense } from "react";
import type { Metadata } from "next";
import { RoutinesSkeleton } from "@/components/layout/page-skeletons";
import { RoutineBuilderView } from "@/features/routines/components/routine-builder-view";

export const metadata: Metadata = {
  title: "New Routine",
};

export default function NewRoutinePage() {
  return (
    <Suspense fallback={<RoutinesSkeleton />}>
      <RoutineBuilderView />
    </Suspense>
  );
}
