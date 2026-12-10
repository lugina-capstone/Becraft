"use client";

import { BrainIcon } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

import type { StressCategory, TechnostressStudent } from "./technostress-data";

const CATEGORY_BAR_CLASS: Record<StressCategory, string> = {
  Tinggi: "bg-danger-500",
  Sedang: "bg-primary-500",
  Rendah: "bg-success-500",
};

export interface StudentStressScoreChartProps {
  students: TechnostressStudent[];
  axisLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function StudentStressScoreChart({
  students,
  axisLabel = "Skor Kalkulasi Stres (0.00 – 5.00)",
  emptyTitle = "Tidak ada siswa pada filter kategori",
  emptyDescription = "Pilih minimal satu kategori stres di atas untuk menampilkan grafik skor.",
  className,
}: StudentStressScoreChartProps) {
  if (students.length === 0) {
    return (
      <EmptyState
        icon={BrainIcon}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground">
        <span>{axisLabel}</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-danger-500" />
            Tinggi (≥ 3.50)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary-500" />
            Sedang (2.50–3.49)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-success-500" />
            Rendah (&lt; 2.50)
          </span>
        </div>
      </div>

      <div className="relative flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4">
        {students.map((student) => {
          const score = student.kalkulasi ?? 0;
          const widthPct = Math.min(100, Math.max(4, (score / 5) * 100));
          const cat = student.kategori ?? "Sedang";
          return (
            <div
              key={student.id}
              className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[200px_1fr_76px] sm:gap-3"
            >
              <div className="flex items-center justify-between gap-2 sm:justify-start">
                <span className="truncate text-small-medium text-foreground">
                  {student.name}
                </span>
                <span className="shrink-0 text-caption text-muted-foreground">
                  ({student.id})
                </span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-muted">
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-1/2 z-10 w-px bg-success-700/40"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-[70%] z-10 w-px bg-danger-700/40"
                />
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    CATEGORY_BAR_CLASS[cat],
                  )}
                  style={{ width: `${widthPct}%` }}
                  title={`${student.name} · Skor ${score.toFixed(2)} (${cat})`}
                />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <span className="text-small-strong text-foreground tabular-nums">
                  {score.toFixed(2)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
