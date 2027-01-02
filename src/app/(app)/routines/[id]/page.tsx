import { Suspense } from "react";
import type { Metadata } from "next";
import { RoutinesSkeleton } from "@/components/layout/page-skeletons";
import { RoutineBuilderView } from "@/features/routines/components/routine-builder-view";

export const metadata: Metadata = {
  title: "Edit Routine",
};

async function RoutineDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoutineBuilderView routineId={id} />;
}

export default function EditRoutinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RoutinesSkeleton />}>
      <RoutineDetailContent params={params} />
    </Suspense>
  );
}
