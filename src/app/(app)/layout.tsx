import { Suspense, type ReactNode } from "react";
import { AppHeader } from "@/components/layout/app-header";
import {
  NavTransitionProvider,
  SwipePageViewport,
} from "@/components/layout/app-nav-transition";
import { BottomNav } from "@/components/layout/bottom-nav";
import { OfflineBanner } from "@/components/layout/offline-banner";

export default function AppShellLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-forge focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-forge-foreground"
      >
        Skip to main content
      </a>

      <AppHeader />
      <OfflineBanner />

      <Suspense fallback={null}>
        <NavTransitionProvider>
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-lg flex-1 px-4 pb-28 pt-5 outline-none"
          >
            <SwipePageViewport>{children}</SwipePageViewport>
          </main>

          <BottomNav />
        </NavTransitionProvider>
      </Suspense>
    </div>
  );
}
