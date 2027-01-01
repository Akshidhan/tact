import { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardSkeleton } from "@/components/layout/page-skeletons";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";

export const metadata: Metadata = {
  title: "Today",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardView />
    </Suspense>
  );
}
