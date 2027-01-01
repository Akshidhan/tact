import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "relative overflow-hidden rounded-lg bg-muted/75 before:absolute before:inset-0 before:-translate-x-full before:animate-[skeleton-shimmer_1.2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-foreground/10 before:to-transparent motion-reduce:before:animate-none",
        className,
      )}
      {...props}
    />
  );
}
