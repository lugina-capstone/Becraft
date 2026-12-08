"use client";

import { LayersIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import {
  UKK_CATEGORIES,
  UKK_CATEGORY_BAR_CLASS,
  type UkkPaketComposition,
} from "./ukk-data";

export interface UkkPaketTabProps {
  yearsWithPaket: string[];
  groupedPaketSummary: Array<{
    paket: string;
    rata2: number;
    jumlah: number;
  }>;
  paketComposition: UkkPaketComposition[];
  effectivePaketYear: string;
  onSelectPaketYear: (year: string) => void;
  rubrikColors: Record<string, string>;
  className?: string;
}

export function UkkPaketTab({
  yearsWithPaket,
  groupedPaketSummary,
  paketComposition,
  effectivePaketYear,
  onSelectPaketYear,
  rubrikColors,
  className,
}: UkkPaketTabProps) {
  if (yearsWithPaket.length === 0) {
    return (
      <div className={cn("lg:col-span-2", className)}>
        <EmptyState
          icon={LayersIcon}
          title="Belum ada kolom paket soal"
          description="Tambahkan kolom 'paket' pada data UKK untuk membandingkan nilai antar paket soal."
        />
      </div>
    );
  }

  return (
    <div className={cn("grid grid-cols-1 gap-6 lg:grid-cols-2", className)}>
      <Card>
        <CardHeader>
          <CardTitle>Rata-rata Nilai per Paket Soal</CardTitle>
          <CardDescription>
            Perbandingan rata-rata nilai antar paket soal per tahun.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {groupedPaketSummary.map((item) => (
            <div
              key={item.paket}
              className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/30 p-3"
            >
              <div className="flex items-center justify-between text-small">
                <span className="font-semibold text-foreground">
                  {item.paket}
                </span>
                <span className="text-caption-strong text-muted-foreground tabular-nums">
                  Rata-rata {item.rata2.toFixed(1)} ({item.jumlah} siswa)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary-500"
                  style={{ width: `${Math.min(100, item.rata2)}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Komposisi Kesimpulan per Paket</CardTitle>
          <CardDescription>
            Proporsi tingkat kompetensi siswa per paket soal pada tahun
            terpilih.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 sm:w-56">
            <Label>Tahun</Label>
            <Select
              value={effectivePaketYear}
              onValueChange={(val) => {
                if (val) onSelectPaketYear(val);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{effectivePaketYear}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {yearsWithPaket.map((yr) => (
                  <SelectItem key={yr} value={yr}>
                    {yr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-3">
            {Array.from(
              new Set(
                paketComposition
                  .filter((p) => String(p.tahun) === effectivePaketYear)
                  .map((p) => p.paket),
              ),
            )
              .sort()
              .map((paket) => {
                const sub = paketComposition.filter(
                  (p) =>
                    String(p.tahun) === effectivePaketYear && p.paket === paket,
                );
                const paketTotal = sub.reduce((acc, item) => acc + item.n, 0);
                return (
                  <div
                    key={paket}
                    className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/30 p-3"
                  >
                    <div className="flex items-center justify-between text-small-strong text-foreground">
                      <span>{paket}</span>
                      <span className="text-caption text-muted-foreground">
                        {paketTotal} siswa
                      </span>
                    </div>
                    <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-muted">
                      {UKK_CATEGORIES.map((cat) => {
                        const match = sub.find((p) => p.kesimpulan === cat);
                        const pct = match?.persen ?? 0;
                        if (pct === 0) return null;
                        const barColor = rubrikColors[cat];
                        return (
                          <div
                            key={cat}
                            className={cn(
                              "h-full",
                              !barColor && UKK_CATEGORY_BAR_CLASS[cat],
                            )}
                            style={{
                              width: `${pct}%`,
                              ...(barColor
                                ? { backgroundColor: barColor }
                                : {}),
                            }}
                            title={`${cat}: ${pct.toFixed(1)}%`}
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
  );
}
