"use client";

import { cn } from "@/lib/utils";

import type { TopNgramItem } from "./technostress-data";

export interface TopPhrasesChartProps {
  items: TopNgramItem[];
  barClass: string;
  emptyLabel: string;
  className?: string;
}

export function TopPhrasesChart({
  items,
  barClass,
  emptyLabel,
  className,
}: TopPhrasesChartProps) {
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-4 text-small text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  const max = Math.max(...items.map((item) => item.Frekuensi), 1);

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      {items.map((item) => {
        const widthPct = Math.max(8, Math.round((item.Frekuensi / max) * 100));
        return (
          <div key={item.Frasa} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-small">
              <span className="truncate font-medium text-foreground">
                {item.Frasa}
              </span>
              <span className="shrink-0 text-caption-strong text-muted-foreground tabular-nums">
                {item.Frekuensi}x
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full transition-all", barClass)}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
