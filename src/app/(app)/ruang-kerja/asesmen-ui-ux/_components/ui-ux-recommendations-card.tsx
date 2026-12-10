"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { UiUxQuadrant, UiUxRecommendation } from "./ui-ux-data";

const QUADRANT_LABEL_STYLE: Record<
  UiUxQuadrant,
  { dotClass: string; textClass: string }
> = {
  Rentan: { dotClass: "bg-danger-500", textClass: "text-danger-600" },
  Potensial: { dotClass: "bg-warning-500", textClass: "text-warning-700" },
  Adaptif: { dotClass: "bg-primary-500", textClass: "text-primary-600" },
  Unggul: { dotClass: "bg-success-600", textClass: "text-success-700" },
};

export interface UiUxRecommendationsCardProps {
  recommendations: UiUxRecommendation[];
  title?: string;
  className?: string;
}

export function UiUxRecommendationsCard({
  recommendations,
  title = "Rekomendasi Pembinaan",
  className,
}: UiUxRecommendationsCardProps) {
  return (
    <Card className={cn("h-full", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {recommendations.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-small text-muted-foreground">
            Rekomendasi pembinaan per kuadran belum tersedia di mode live karena
            endpoint <code>/api/v1/assessments/ui-ux</code> tidak mengekspor
            data kesiapan psikologis.
          </p>
        ) : (
          recommendations.map((rec) => {
            const style = QUADRANT_LABEL_STYLE[rec.quadrant];
            return (
              <div
                key={rec.priority}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      style.dotClass,
                    )}
                  />
                  <span className={cn("text-caption-strong", style.textClass)}>
                    Prioritas {rec.priority} - Kuadran {rec.quadrant} (
                    {rec.count} Siswa)
                  </span>
                </div>
                <p className="text-small-strong text-foreground">{rec.title}</p>
                <p className="text-caption leading-relaxed text-muted-foreground">
                  {rec.description}
                </p>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
