"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { UiUxRubricStat } from "./ui-ux-data";

export interface UiUxRubricAnalysisCardProps {
  stats: UiUxRubricStat[];
  title?: string;
  className?: string;
}

export function UiUxRubricAnalysisCard({
  stats,
  title = "Analisis Rubrik Teknis UI/UX",
  className,
}: UiUxRubricAnalysisCardProps) {
  return (
    <Card className={cn("h-full", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {stats.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-small text-muted-foreground">
            Rincian kriteria rubrik belum tersedia untuk acara/tugas ini.
          </p>
        ) : (
          stats.map((item, idx) => {
            const badgeTone =
              item.percentage >= 80
                ? "success"
                : item.percentage >= 70
                  ? "primary"
                  : item.percentage >= 55
                    ? "warning"
                    : "danger";
            return (
              <div
                key={item.criterionId}
                className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-small-strong text-foreground">
                    {idx + 1}. {item.criterionName}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge filled tone={badgeTone} size="sm">
                      {item.qualityLabel}
                    </Badge>
                    <span className="text-small-strong text-foreground tabular-nums">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary-500 transition-all"
                    style={{ width: `${Math.min(100, item.percentage)}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
