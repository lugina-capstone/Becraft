"use client";

import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { cn } from "@/lib/utils";

import type { UiUxQuadrant } from "./ui-ux-data";

export interface UiUxSummaryCardsProps {
  averageUiUxScore: number;
  averagePsychReadiness: number | null;
  quadrantCounts: Record<UiUxQuadrant, { count: number; pct: number }> | null;
  urgentCount: number | null;
  urgentNote: string | null;
  className?: string;
}

export function UiUxSummaryCards({
  averageUiUxScore,
  averagePsychReadiness,
  quadrantCounts,
  urgentCount,
  urgentNote,
  className,
}: UiUxSummaryCardsProps) {
  const quadrantItems: Array<{
    key: UiUxQuadrant;
    dotClass: string;
  }> = [
    { key: "Unggul", dotClass: "bg-success-600" },
    { key: "Potensial", dotClass: "bg-primary-500" },
    { key: "Adaptif", dotClass: "bg-warning-500" },
    { key: "Rentan", dotClass: "bg-danger-500" },
  ];

  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="text-h3 text-foreground">Ringkasan</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Rata-Rata Skor UI/UX"
          value={`${averageUiUxScore.toFixed(1)}/100`}
          tone="primary"
        />

        <StatCard
          label="Kesiapan Psikologis"
          value={
            averagePsychReadiness !== null
              ? `${averagePsychReadiness.toFixed(1)}/100`
              : "Belum tersedia"
          }
          delta={
            averagePsychReadiness === null
              ? "Tidak diekspor API live"
              : undefined
          }
          tone="neutral"
        />

        <Card>
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="text-caption text-muted-foreground">
                Distribusi Kuadran
              </span>
              {quadrantCounts ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {quadrantItems.map((q) => (
                    <div key={q.key} className="flex items-start gap-1.5">
                      <span
                        className={cn(
                          "mt-1 size-2 shrink-0 rounded-full",
                          q.dotClass,
                        )}
                      />
                      <div className="min-w-0 leading-tight">
                        <p className="text-caption-strong text-foreground">
                          {q.key}
                        </p>
                        <p className="text-caption text-muted-foreground tabular-nums">
                          {quadrantCounts[q.key].count} (
                          {quadrantCounts[q.key].pct}%)
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-caption leading-snug text-muted-foreground">
                  Belum tersedia di mode live (memerlukan skor kesiapan
                  psikologis).
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-caption text-muted-foreground">
                Rekomendasi Tindakan
              </span>
              {urgentCount !== null ? (
                <>
                  <div className="text-caption-strong text-danger-700">
                    • {urgentCount} Siswa Butuh Tindak Lanjut Cepat
                  </div>
                  {urgentNote && (
                    <p className="text-caption leading-snug text-muted-foreground">
                      {urgentNote}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-caption leading-snug text-muted-foreground">
                  Belum tersedia di mode live karena tidak ada data kesiapan
                  psikologis.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
