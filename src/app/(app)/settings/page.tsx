import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsView } from "@/features/settings/components/settings-view";

export const metadata: Metadata = {
  title: "Settings",
};

function SettingsFallback() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-80 w-full" />
      <Skeleton className="h-36 w-full" />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <SettingsView />
    </Suspense>
  );
}
