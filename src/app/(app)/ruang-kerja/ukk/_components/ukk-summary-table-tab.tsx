"use client";

import { DownloadIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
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

import { TablePaginationBar } from "./table-pagination-bar";
import type { UkkYearSummary } from "./ukk-data";

export interface UkkSummaryTableTabProps {
  paginatedSummaries: UkkYearSummary[];
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (next: number) => void;
  onDownloadCsv: () => void;
  className?: string;
}

export function UkkSummaryTableTab({
  paginatedSummaries,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onDownloadCsv,
  className,
}: UkkSummaryTableTabProps) {
  return (
    <Card className={cn(className)}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>Tabel Ringkasan per Tahun</CardTitle>
            <CardDescription>
              Statistik lengkap nilai UKK per tahun yang dipilih.
            </CardDescription>
          </div>
          <Button variant="secondary" size="sm" onClick={onDownloadCsv}>
            <DownloadIcon aria-hidden="true" className="size-4" />
            Download Ringkasan (CSV)
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tahun</TableHead>
                <TableHead className="text-right">Jumlah Siswa</TableHead>
                <TableHead className="text-right">Rata-rata</TableHead>
                <TableHead className="text-right">Median</TableHead>
                <TableHead className="text-right">Min</TableHead>
                <TableHead className="text-right">Maks</TableHead>
                <TableHead className="text-right">% Kompeten+</TableHead>
                <TableHead className="text-right">% Belum Kompeten</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedSummaries.map((s) => (
                <TableRow key={s.tahun}>
                  <TableCell className="font-semibold tabular-nums">
                    {s.tahun}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.jumlah}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.rata2.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.median.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.minimum.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.maksimum.toFixed(1)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.pct_kompeten.toFixed(1)}%
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {s.pct_belum.toFixed(1)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <TablePaginationBar
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          onPageChange={onPageChange}
        />
      </CardContent>
    </Card>
  );
}
