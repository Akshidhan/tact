import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";

export const metadata: Metadata = {
  title: "Set up your schedule",
};

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh w-full max-w-md items-center px-4">
          <Skeleton className="h-[520px] w-full rounded-xl" />
        </div>
      }
    >
      <OnboardingForm />
    </Suspense>
  );
}
