import type { ReactNode } from "react";
import Link from "next/link";
import { Flame } from "lucide-react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background px-4 pb-8 pt-safe pb-safe">
      <header className="mx-auto flex w-full max-w-md items-center justify-between py-5">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg text-base font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-forge text-forge-foreground">
            <Flame className="size-4" aria-hidden="true" />
          </span>
          <span>Tact</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start pt-4 sm:justify-center sm:pt-0">
        {children}
      </main>
    </div>
  );
}
