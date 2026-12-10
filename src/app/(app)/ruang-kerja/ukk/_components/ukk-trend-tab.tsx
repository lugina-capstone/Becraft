"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import {
  UKK_CATEGORIES,
  UKK_CATEGORY_BADGE_TONE,
  UKK_CATEGORY_BAR_CLASS,
  type UkkCategoryProportion,
  type UkkYearSummary,
} from "./ukk-data";

export interface UkkTrendTabProps {
  summaries: UkkYearSummary[];
  categoryProportions: UkkCategoryProportion[];
  rubrikColors: Record<string, string>;
  className?: string;
}

export function UkkTrendTab({
  summaries,
  categoryProportions,
  rubrikColors,
  className,
}: UkkTrendTabProps) {
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Rata-rata & Median per Tahun */}
        <Card>
          <CardHeader>
            <CardTitle>Rata-rata &amp; Median Nilai per Tahun</CardTitle>
            <CardDescription>
              Skala nilai 0–100 dengan garis batas kategori (61, 75, 91).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-4 text-caption text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary-500" />
                Rata-rata
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-success-600" />
                Median
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {summaries.map((s) => (
                <div
                  key={s.tahun}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-muted/30 p-3"
                >
                  <div className="flex items-center justify-between text-small-strong text-foreground">
                    <span>Tahun {s.tahun}</span>
                    <span className="text-caption text-muted-foreground">
                      {s.jumlah} siswa
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-[72px_1fr_44px] items-center gap-2 text-caption">
                      <span className="text-muted-foreground">Rata-rata</span>
                      <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary-500"
                          style={{
                            width: `${Math.min(100, s.rata2)}%`,
                          }}
                        />
                      </div>
                      <span className="text-right font-semibold text-foreground tabular-nums">
                        {s.rata2.toFixed(1)}
                      </span>
                    </div>
                    <div className="grid grid-cols-[72px_1fr_44px] items-center gap-2 text-caption">
                      <span className="text-muted-foreground">Median</span>
                      <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-success-600"
                          style={{
                            width: `${Math.min(100, s.median)}%`,
                          }}
                        />
                      </div>
                      <span className="text-right font-semibold text-foreground tabular-nums">
                        {s.median.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Proporsi Kesimpulan per Tahun (100%) */}
        <Card>
          <CardHeader>
            <CardTitle>Proporsi Kesimpulan per Tahun (100%)</CardTitle>
            <CardDescription>
              Sebaran persentase siswa di setiap kategori kelulusan UKK.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3 text-caption text-muted-foreground">
              {UKK_CATEGORIES.map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-2.5 rounded-full",
                      !rubrikColors[cat] && UKK_CATEGORY_BAR_CLASS[cat],
                    )}
                    style={
                      rubrikColors[cat]
                        ? { backgroundColor: rubrikColors[cat] }
                        : undefined
                    }
                  />
                  {cat}
                </span>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              {summaries.map((s) => {
                const yearProps = categoryProportions.filter(
                  (p) => p.tahun === s.tahun,
                );
                return (
                  <div
                    key={s.tahun}
                    className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/30 p-3"
                  >
                    <div className="flex items-center justify-between text-small-strong text-foreground">
                      <span>Tahun {s.tahun}</span>
                      <span className="text-caption text-muted-foreground">
                        {Math.round(s.pct_kompeten)}% Kompeten+
                      </span>
                    </div>
                    <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted">
                      {UKK_CATEGORIES.map((cat) => {
                        const match = yearProps.find(
                          (p) => p.kesimpulan === cat,
                        );
                        const pct = match?.persen ?? 0;
                        const count = match?.n ?? 0;
                        if (pct === 0) return null;
                        const barColor = match?.warna || rubrikColors[cat];
                        return (
                          <div
                            key={cat}
                            className={cn(
                              "h-full transition-all",
                              !barColor && UKK_CATEGORY_BAR_CLASS[cat],
                            )}
                            style={{
                              width: `${pct}%`,
                              ...(barColor
                                ? { backgroundColor: barColor }
                                : {}),
                            }}
                            title={`${cat}: ${pct.toFixed(1)}% (${count} siswa)`}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Persentase Tiap Kategori Antar Tahun (Matriks) */}
      <Card>
        <CardHeader>
          <CardTitle>Persentase Tiap Kategori Antar Tahun</CardTitle>
          <CardDescription>
            Perbandingan persentase siswa (%) di setiap kategori dari tahun ke
            tahun.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kesimpulan</TableHead>
                  {summaries.map((s) => (
                    <TableHead key={s.tahun} className="text-right">
                      {s.tahun}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {UKK_CATEGORIES.map((cat) => (
                  <TableRow key={cat}>
                    <TableCell>
                      <Badge filled tone={UKK_CATEGORY_BADGE_TONE[cat]}>
                        {cat}
                      </Badge>
                    </TableCell>
                    {summaries.map((s) => {
                      const match = categoryProportions.find(
                        (p) => p.tahun === s.tahun && p.kesimpulan === cat,
                      );
                      const pct = match?.persen ?? 0;
                      return (
                        <TableCell
                          key={s.tahun}
                          className="text-right font-medium tabular-nums"
                        >
                          {pct.toFixed(1)}%
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
