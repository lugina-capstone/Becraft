"use client";

import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

import {
  TABLE_PAGE_SIZE,
  TablePaginationBar,
} from "../../ukk/_components/table-pagination-bar";
import { QUADRANT_BADGE_TONE, type UiUxStudentRow } from "./ui-ux-data";

export interface UiUxStudentTableCardProps {
  students: UiUxStudentRow[];
  title?: string;
  className?: string;
}

export function UiUxStudentTableCard({
  students,
  title = "Data Siswa",
  className,
}: UiUxStudentTableCardProps) {
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);

  const filteredStudents = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q) ||
        (s.quadrant?.toLowerCase().includes(q) ?? false) ||
        s.participantRef.toLowerCase().includes(q),
    );
  }, [students, query]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / TABLE_PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedStudents = React.useMemo(
    () =>
      filteredStudents.slice(
        (currentPage - 1) * TABLE_PAGE_SIZE,
        currentPage * TABLE_PAGE_SIZE,
      ),
    [filteredStudents, currentPage],
  );

  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-h3 text-foreground">{title}</h2>
        <SearchInput
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Cari nama siswa, kelas, atau kuadran…"
          aria-label="Cari data siswa UI/UX"
          className="sm:max-w-xs"
        />
      </div>

      <Card>
        <CardHeader className="sr-only">
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">No</TableHead>
                  <TableHead>Nama Siswa</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead className="text-right">Skor UI/UX</TableHead>
                  <TableHead className="text-right">
                    Kesiapan Psikologi
                  </TableHead>
                  <TableHead className="text-right">Kuadran</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedStudents.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-body text-muted-foreground"
                    >
                      Tidak ada siswa yang cocok dengan pencarian &ldquo;
                      {query.trim()}&rdquo;.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedStudents.map((row, idx) => {
                    const rowNumber =
                      (currentPage - 1) * TABLE_PAGE_SIZE + idx + 1;
                    return (
                      <TableRow key={row.participantRef}>
                        <TableCell className="text-muted-foreground tabular-nums">
                          {rowNumber}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {row.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {row.kelas}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {row.uiUxScore}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {row.psychReadiness !== null ? (
                            <div className="flex flex-col items-end leading-tight">
                              <span className="font-medium text-foreground">
                                {row.psychReadiness}
                              </span>
                              <span className="text-caption text-muted-foreground">
                                {row.psychLabel}
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {row.quadrant ? (
                            <Badge
                              filled
                              tone={QUADRANT_BADGE_TONE[row.quadrant]}
                            >
                              {row.quadrant}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <TablePaginationBar
            page={currentPage}
            totalPages={totalPages}
            totalItems={filteredStudents.length}
            pageSize={TABLE_PAGE_SIZE}
            itemLabel="siswa"
            onPageChange={setPage}
          />
        </CardContent>
      </Card>
    </section>
  );
}
