"use client";

import { Badge } from "@/components/ui/badge";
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
import { UKK_CATEGORY_BADGE_TONE, type UkkStudentRecord } from "./ukk-data";

export interface UkkStudentTableCardProps {
  paginatedStudents: UkkStudentRecord[];
  searchedCount: number;
  filteredCount: number;
  tableQuery: string;
  onTableQueryChange: (query: string) => void;
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
  className?: string;
}

export function UkkStudentTableCard({
  paginatedStudents,
  searchedCount,
  filteredCount,
  tableQuery,
  onTableQueryChange,
  page,
  totalPages,
  onPageChange,
  className,
}: UkkStudentTableCardProps) {
  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle>Data Siswa</CardTitle>
        <CardDescription>
          Menampilkan {searchedCount} dari {filteredCount} baris data siswa.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SearchInput
          value={tableQuery}
          onChange={(e) => onTableQueryChange(e.target.value)}
          placeholder="Cari nama siswa, tahun, paket, sumber, atau kesimpulan…"
          aria-label="Cari data siswa UKK"
          className="sm:max-w-sm"
        />

        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Siswa</TableHead>
                <TableHead className="text-right">Tahun</TableHead>
                <TableHead>Paket Soal</TableHead>
                <TableHead>Sumber</TableHead>
                <TableHead className="text-right">Nilai</TableHead>
                <TableHead>Kesimpulan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedStudents.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-body text-muted-foreground"
                  >
                    Tidak ada data siswa yang cocok dengan pencarian &ldquo;
                    {tableQuery.trim()}&rdquo;.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedStudents.map((row, idx) => (
                  <TableRow key={`${row.tahun}-${row.nama ?? "siswa"}-${idx}`}>
                    <TableCell className="font-medium">
                      {row.nama ?? "-"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.tahun}
                    </TableCell>
                    <TableCell>{row.paket ?? "-"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.sumber ?? "-"}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {row.nilai.toFixed(1)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        filled
                        tone={UKK_CATEGORY_BADGE_TONE[row.kesimpulan]}
                      >
                        {row.kesimpulan}
                      </Badge>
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
          onPageChange={onPageChange}
        />
      </CardContent>
    </Card>
  );
}
