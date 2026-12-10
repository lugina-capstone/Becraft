"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type {
  UkkCategory,
  UkkCategoryProportion,
  UkkDistributionStat,
} from "./ukk-data";

const SCORE_BINS: ReadonlyArray<{
  category: UkkCategory;
  label: string;
  tone: string;
}> = [
  {
    category: "Belum Kompeten",
    label: "< 61 (Belum Kompeten)",
    tone: "bg-danger-500",
  },
  {
    category: "Cukup Kompeten",
    label: "61–74 (Cukup Kompeten)",
    tone: "bg-warning-500",
  },
  {
    category: "Kompeten",
    label: "75–90 (Kompeten)",
    tone: "bg-primary-500",
  },
  {
    category: "Sangat Kompeten",
    label: "91–100 (Sangat Kompeten)",
    tone: "bg-success-600",
  },
];

export interface UkkDistributionTabProps {
  boxStats: UkkDistributionStat[];
  categoryProportions: UkkCategoryProportion[];
  totalFilteredCount: number;
  className?: string;
}

export function UkkDistributionTab({
  boxStats,
  categoryProportions,
  totalFilteredCount,
  className,
}: UkkDistributionTabProps) {
  return (
    <div className={cn("grid grid-cols-1 gap-6 lg:grid-cols-2", className)}>
      <Card>
        <CardHeader>
          <CardTitle>Sebaran Nilai per Tahun (Box Plot)</CardTitle>
          <CardDescription>
            Menampilkan rentang minimum–maksimum, kuartil (Q1–Q3), dan median
            pada skala 0–100.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            {boxStats.map((box) => (
              <div
                key={box.tahun}
                className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3.5"
              >
                <div className="flex items-center justify-between text-small-strong text-foreground">
                  <span>Tahun {box.tahun}</span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    Min {box.min.toFixed(1)} · Med {box.median.toFixed(1)} ·
                    Maks {box.max.toFixed(1)}
                  </span>
                </div>
                <div className="relative h-6 w-full rounded-full bg-muted">
                  {/* Garis batas 61, 75, 91 */}
                  {[61, 75, 91].map((mark) => (
                    <span
                      key={mark}
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px bg-border"
                      style={{ left: `${mark}%` }}
                    />
                  ))}
                  {/* Whisker min-max */}
                  <div
                    className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-primary-400"
                    style={{
                      left: `${box.min}%`,
                      width: `${Math.max(1, box.max - box.min)}%`,
                    }}
                  />
                  {/* Box Q1-Q3 */}
                  <div
                    className="absolute top-1 bottom-1 rounded-md bg-primary-500/85"
                    style={{
                      left: `${box.q1}%`,
                      width: `${Math.max(2, box.q3 - box.q1)}%`,
                    }}
                    title={`Q1: ${box.q1.toFixed(1)} | Median: ${box.median.toFixed(1)} | Q3: ${box.q3.toFixed(1)}`}
                  />
                  {/* Median marker */}
                  <span
                    className="absolute top-0.5 bottom-0.5 w-0.5 bg-card"
                    style={{ left: `${box.median}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Histogram Rentang Nilai</CardTitle>
          <CardDescription>
            Distribusi jumlah siswa pada tiap rentang nilai rubrik UKK.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {SCORE_BINS.map((bin) => {
            const count = categoryProportions
              .filter((p) => p.kesimpulan === bin.category)
              .reduce((acc, p) => acc + p.n, 0);
            const pct =
              totalFilteredCount > 0 ? (count / totalFilteredCount) * 100 : 0;
            return (
              <div key={bin.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-small">
                  <span className="font-medium text-foreground">
                    {bin.label}
                  </span>
                  <span className="text-caption-strong text-muted-foreground tabular-nums">
                    {count} siswa ({pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", bin.tone)}
                    style={{ width: `${Math.max(2, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
