import {
  ClipboardList,
  Flame,
  Settings,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";

export const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Today",
    icon: Flame,
    accentVar: "var(--nav-accent-today)",
  },
  {
    href: "/routines",
    label: "Routines",
    icon: ClipboardList,
    accentVar: "var(--nav-accent-routines)",
  },
  {
    href: "/machines",
    label: "Machines",
    icon: SlidersHorizontal,
    accentVar: "var(--nav-accent-machines)",
  },
  {
    href: "/progress",
    label: "Progress",
    icon: TrendingUp,
    accentVar: "var(--nav-accent-progress)",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    accentVar: "var(--nav-accent-settings)",
  },
] as const;

export type AppTabHref = (typeof NAV_ITEMS)[number]["href"];

export function getNavIndex(pathname: string | null | undefined): number {
  if (!pathname) return 0;
  const idx = NAV_ITEMS.findIndex(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return idx >= 0 ? idx : 0;
}
