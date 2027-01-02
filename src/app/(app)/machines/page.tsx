import { Suspense } from "react";
import type { Metadata } from "next";
import { MachinesSkeleton } from "@/components/layout/page-skeletons";
import { MachinesView } from "@/features/machines/components/machines-view";

export const metadata: Metadata = {
  title: "Machines",
};

export default function MachinesPage() {
  return (
    <Suspense fallback={<MachinesSkeleton />}>
      <MachinesView />
    </Suspense>
  );
}
