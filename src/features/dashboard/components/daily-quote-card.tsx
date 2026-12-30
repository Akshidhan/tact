"use client";

import { Quote } from "lucide-react";
import type { DailyQuote } from "@/types/database";

export function DailyQuoteCard({
  quote,
}: {
  quote: DailyQuote | null | undefined;
}) {
  if (!quote) return null;

  return (
    <figure className="rounded-xl border border-border/70 bg-card/50 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <Quote
          className="mt-0.5 size-4 shrink-0 text-forge/75"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1">
          <blockquote className="text-sm leading-relaxed text-foreground/90">
            &ldquo;{quote.quote_text}&rdquo;
          </blockquote>
          <figcaption className="text-xs font-medium text-muted-foreground">
            — <cite className="not-italic">{quote.author}</cite>
          </figcaption>
        </div>
      </div>
    </figure>
  );
}
