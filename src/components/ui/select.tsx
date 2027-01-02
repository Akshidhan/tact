import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "flex min-h-12 w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-base text-foreground shadow-xs transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive aria-[invalid=true]:outline-destructive",
        className,
      )}
      {...props}
    />
  );
}
