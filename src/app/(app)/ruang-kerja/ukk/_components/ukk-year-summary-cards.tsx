"use client";

import { AwardIcon } from "lucide-react";

import { StatCard } from "@/components/ui/stat-card";
import { cn } from "@/lib/utils";

import type { UkkYearSummary } from "./ukk-data";

export interface UkkYearSummaryCardsProps {
  summaries: UkkYearSummary[];
  title?: string;
  className?: string;
}

export function UkkYearSummaryCards({
  summaries,
  title = "Ringkasan per Tahun",
  className,
}: UkkYearSummaryCardsProps) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="text-h2 text-foreground">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map((item) => {
          const diff = item.delta_rata2;
          const diffText =
            diff !== null
              ? `${diff >= 0 ? "+" : ""}${diff.toFixed(1)} vs sebelumnya`
              : `${item.jumlah} siswa`;

          return (
            <StatCard
              key={item.tahun}
              icon={AwardIcon}
              label={`Rata-rata ${item.tahun}`}
              value={item.rata2.toFixed(1)}
              delta={`${diffText} · ${Math.round(item.pct_kompeten)}% Kompeten+`}
              tone={
                diff === null ? "primary" : diff >= 0 ? "success" : "warning"
              }
            />
          );
        })}
      </div>
    </section>
  );
}
