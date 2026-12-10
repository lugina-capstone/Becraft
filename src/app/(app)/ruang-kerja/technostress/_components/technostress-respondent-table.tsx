"use client";

import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SearchInput } from "@/components/ui/search-input";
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
import type { StressCategory, TechnostressStudent } from "./technostress-data";

const CATEGORY_BADGE_TONE: Record<
  StressCategory,
  "danger" | "primary" | "success"
> = {
  Tinggi: "danger",
  Sedang: "primary",
  Rendah: "success",
};

export interface TechnostressRespondentTableProps {
  totalStudents: number;
  searchedCount: number;
  paginatedStudents: TechnostressStudent[];
  showRawTable: boolean;
  onToggleRawTable: () => void;
  tableQuery: string;
  onTableQueryChange: (query: string) => void;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (next: number) => void;
  className?: string;
}

export function TechnostressRespondentTable({
  totalStudents,
  searchedCount,
  paginatedStudents,
  showRawTable,
  onToggleRawTable,
  tableQuery,
  onTableQueryChange,
  page,
  totalPages,
  pageSize,
  onPageChange,
  className,
}: TechnostressRespondentTableProps) {
  return (
    <Card className={cn(className)}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>Data Responden</CardTitle>
            <CardDescription>
              Menampilkan {totalStudents} baris data responden.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onToggleRawTable}
          >
            {showRawTable ? (
              <>
                <ChevronUpIcon aria-hidden="true" className="size-4" />
                Sembunyikan Tabel
              </>
            ) : (
              <>
                <ChevronDownIcon aria-hidden="true" className="size-4" />
                Tampilkan Tabel
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      {showRawTable && (
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={tableQuery}
              onChange={(e) => onTableQueryChange(e.target.value)}
              placeholder="Cari ID, nama siswa, atau gabungan esai…"
              aria-label="Cari ID, nama siswa, atau gabungan esai"
              className="sm:max-w-sm"
            />
            <span className="text-small text-muted-foreground">
              Menampilkan {searchedCount} dari {totalStudents} responden
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Nama Siswa</TableHead>
                  <TableHead>Waktu Submit</TableHead>
                  <TableHead className="text-right">Skor</TableHead>
                  <TableHead className="text-right">Skala</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="min-w-64">Gabungan Esai</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedStudents.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-body text-muted-foreground"
                    >
                      Tidak ada responden yang cocok dengan pencarian &ldquo;
                      {tableQuery.trim()}&rdquo;.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedStudents.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium tabular-nums">
                        {row.id}
                      </TableCell>
                      <TableCell>{row.name}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {row.post_date ?? "-"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.kalkulasi !== null && row.kalkulasi !== undefined
                          ? row.kalkulasi.toFixed(2)
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.rounded_scale ?? "-"}
                      </TableCell>
                      <TableCell>
                        {row.kategori && row.kategori in CATEGORY_BADGE_TONE ? (
                          <Badge
                            filled
                            tone={CATEGORY_BADGE_TONE[row.kategori]}
                          >
                            {row.kategori}
                          </Badge>
                        ) : (
                          (row.kategori ?? "-")
                        )}
                      </TableCell>
                      <TableCell className="max-w-md text-small text-muted-foreground">
                        {row.essay_text ?? "-"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <TablePaginationBar
            page={page}
            totalPages={totalPages}
            totalItems={searchedCount}
            pageSize={pageSize}
            itemLabel="responden"
            onPageChange={onPageChange}
          />
        </CardContent>
      )}
    </Card>
  );
}
