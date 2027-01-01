"use client";

import Link from "next/link";
import { useNavTransition } from "@/components/layout/app-nav-transition";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const { activeIndex, isTransitioning, beginNavigation } = useNavTransition();
  const activeItem = NAV_ITEMS[activeIndex] ?? NAV_ITEMS[0];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/92 backdrop-blur-md pb-safe"
    >
      <ul className="relative mx-auto grid h-16 w-full max-w-lg grid-cols-5 items-center px-1">
        <li
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 left-1 right-1 z-0"
        >
          <div
            data-slot="nav-bubble-track"
            className="h-full w-1/5 px-1 transition-transform duration-300 ease-[var(--ease-snappy)]"
            style={{
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
          >
            <div
              data-slot="nav-bubble"
              data-accent-href={activeItem.href}
              className="h-full w-full rounded-2xl border"
              style={{
                backgroundColor: `color-mix(in oklch, ${activeItem.accentVar} 18%, transparent)`,
                borderColor: `color-mix(in oklch, ${activeItem.accentVar} 46%, transparent)`,
                boxShadow: `0 8px 20px -8px color-mix(in oklch, ${activeItem.accentVar} 65%, transparent)`,
                transform: isTransitioning
                  ? "scaleX(1.12) scaleY(0.92)"
                  : "scaleX(1) scaleY(1)",
                transition:
                  "transform 240ms var(--ease-snappy), background-color 260ms ease, border-color 260ms ease, box-shadow 260ms ease",
              }}
            />
          </div>
        </li>

        {NAV_ITEMS.map((item, idx) => {
          const isActive = idx === activeIndex;
          const Icon = item.icon;

          return (
            <li key={item.href} className="relative z-10 flex justify-center">
              <Link
                href={item.href}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  ) {
                    return;
                  }
                  beginNavigation(item.href);
                }}
                aria-current={isActive ? "page" : undefined}
                style={isActive ? { color: item.accentVar } : undefined}
                className={cn(
                  "relative flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[11px] font-medium transition-[transform,color] duration-200 ease-[var(--ease-snappy)] active:scale-[0.94] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActive
                    ? "font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-5 transition-transform duration-200 ease-[var(--ease-snappy)]",
                    isActive && "-translate-y-0.5 scale-105",
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
