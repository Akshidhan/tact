"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Flame,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today", icon: Flame },
  { href: "/routines", label: "Routines", icon: ClipboardList },
  { href: "/machines", label: "Machines", icon: SlidersHorizontal },
  { href: "/progress", label: "Progress", icon: TrendingUp },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/92 backdrop-blur-md pb-safe"
    >
      <ul className="mx-auto grid h-16 w-full max-w-lg grid-cols-5 items-center px-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <li key={item.href} className="flex justify-center">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition-[transform,color] duration-150 ease-[var(--ease-snappy)] active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActive
                    ? "text-forge"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 h-0.5 w-6 rounded-full bg-forge"
                  />
                ) : null}
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
