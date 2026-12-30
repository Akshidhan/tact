import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/supabase/admin";

async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card/60">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
          <div className="inline-flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-forge" aria-hidden="true" />
            <span>Tact Admin</span>
          </div>
          <Link
            href="/dashboard"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Back to app
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <Suspense
          fallback={
            <div className="flex flex-col gap-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-40 w-full" />
            </div>
          }
        >
          <AdminGuard>{children}</AdminGuard>
        </Suspense>
      </main>
    </div>
  );
}
