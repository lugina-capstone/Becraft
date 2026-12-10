"use client";

import * as React from "react";
import { FilterIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/search-input";
import { cn } from "@/lib/utils";

import type {
  QuestionStat,
  StressCategory,
  TechnostressStudent,
} from "./technostress-data";

const LIKERT_VALUES = [1, 2, 3, 4, 5] as const;

export interface LikertFluctuationLineChartProps {
  students: TechnostressStudent[];
  questions: QuestionStat[];
  title?: string;
  description?: string;
  yAxisLabel?: string;
  averageSeriesLabel?: string;
  helperText?: string;
  showAverage?: boolean;
  onShowAverageChange?: (show: boolean) => void;
  selectedStudentIds?: string[];
  onSelectedStudentIdsChange?: React.Dispatch<React.SetStateAction<string[]>>;
  className?: string;
}

export function LikertFluctuationLineChart({
  students,
  questions,
  title = "Diagram Garis Fluktuasi Nilai Likert Antar Pertanyaan",
  description = "Memantau naik-turunnya nilai Likert (1–5) pada setiap soal dari tiap siswa dibandingkan dengan rata-rata kelas.",
  yAxisLabel = "Nilai Likert",
  averageSeriesLabel = "Rata-rata Kelas",
  helperText = "Arahkan kursor ke titik pada garis untuk melihat detail soal dan nilai.",
  showAverage: showAverageProp,
  onShowAverageChange,
  selectedStudentIds: selectedStudentIdsProp,
  onSelectedStudentIdsChange,
  className,
}: LikertFluctuationLineChartProps) {
  const [internalShowAverage, setInternalShowAverage] = React.useState(true);
  const [internalStudentIds, setInternalStudentIds] = React.useState<string[]>(
    [],
  );
  const showAverage = showAverageProp ?? internalShowAverage;
  const setShowAverage = onShowAverageChange ?? setInternalShowAverage;
  const selectedStudentIds = selectedStudentIdsProp ?? internalStudentIds;
  const setSelectedStudentIds =
    onSelectedStudentIdsChange ?? setInternalStudentIds;
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);
  const [studentSearch, setStudentSearch] = React.useState("");
  const [hoveredPoint, setHoveredPoint] = React.useState<{
    seriesLabel: string;
    question: string;
    value: number;
    cx: number;
    cy: number;
  } | null>(null);

  const studentsWithLikert = React.useMemo(
    () =>
      students.filter(
        (s) => s.likert_answers && Object.keys(s.likert_answers).length > 0,
      ),
    [students],
  );

  const validStudentIdSet = React.useMemo(
    () => new Set(studentsWithLikert.map((s) => s.id)),
    [studentsWithLikert],
  );

  const activeSelectedIds = React.useMemo(
    () => selectedStudentIds.filter((id) => validStudentIdSet.has(id)),
    [selectedStudentIds, validStudentIdSet],
  );

  const visibleStudents = React.useMemo(
    () => studentsWithLikert.filter((s) => activeSelectedIds.includes(s.id)),
    [studentsWithLikert, activeSelectedIds],
  );

  const filteredModalStudents = React.useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    const list = q
      ? studentsWithLikert.filter(
          (s) =>
            s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q),
        )
      : studentsWithLikert;
    return [...list].sort((a, b) =>
      a.name.localeCompare(b.name, "id", { sensitivity: "base" }),
    );
  }, [studentsWithLikert, studentSearch]);

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filterSummaryLabel = React.useMemo(() => {
    const parts: string[] = [];
    if (showAverage) parts.push(averageSeriesLabel);
    if (activeSelectedIds.length > 0) {
      parts.push(`${activeSelectedIds.length} Siswa`);
    }
    return parts.length > 0 ? parts.join(" + ") : null;
  }, [showAverage, activeSelectedIds.length, averageSeriesLabel]);

  if (questions.length < 2 || studentsWithLikert.length === 0) {
    return null;
  }

  const width = 760;
  const height = 320;
  const padLeft = 48;
  const padRight = 28;
  const padTop = 28;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toX = (idx: number) =>
    questions.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (questions.length - 1)) * plotW;
  const toY = (val: number) => padTop + ((5.2 - val) / (5.2 - 0.8)) * plotH;

  const avgPoints = questions
    .map((q, idx) =>
      q.average_score !== null
        ? {
            idx,
            question: q.question,
            value: q.average_score,
            cx: toX(idx),
            cy: toY(q.average_score),
          }
        : null,
    )
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const avgPolyline = avgPoints.map((p) => `${p.cx},${p.cy}`).join(" ");

  const studentColorClass = (kat?: StressCategory) => {
    if (kat === "Tinggi") {
      return { stroke: "stroke-danger-500", fill: "fill-danger-500" };
    }
    if (kat === "Rendah") {
      return { stroke: "stroke-success-600", fill: "fill-success-600" };
    }
    return { stroke: "stroke-primary-400", fill: "fill-primary-400" };
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-t border-border pt-5",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-h3 text-foreground">{title}</h3>
          <p className="text-small text-muted-foreground">{description}</p>
        </div>

        <div className="flex shrink-0 items-center">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsFilterOpen(true)}
          >
            <FilterIcon aria-hidden="true" className="size-4" />
            <span>Filter Data</span>
            {filterSummaryLabel && (
              <Badge filled tone="primary" size="sm">
                {filterSummaryLabel}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Filter Data Grafik Fluktuasi</DialogTitle>
            <DialogDescription>
              Pilih rata-rata kelas dan/atau beberapa siswa untuk dibandingkan
              pada grafik.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  checked={showAverage}
                  onCheckedChange={(checked) =>
                    setShowAverage(Boolean(checked))
                  }
                />
                <span className="text-small-strong text-foreground">
                  {averageSeriesLabel}
                </span>
              </div>
              <span className="h-0.5 w-5 bg-foreground" />
            </label>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-small-strong text-foreground">
                  Pilih Siswa ({activeSelectedIds.length}/
                  {studentsWithLikert.length})
                </span>
                <div className="flex items-center gap-2">
                  {activeSelectedIds.length < studentsWithLikert.length && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setSelectedStudentIds(
                          studentsWithLikert.map((s) => s.id),
                        )
                      }
                    >
                      Pilih Semua
                    </Button>
                  )}
                </div>
              </div>

              <SearchInput
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari nama atau ID siswa…"
                aria-label="Cari nama atau ID siswa"
              />

              <div className="flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-1">
                {filteredModalStudents.length === 0 ? (
                  <p className="py-4 text-center text-small text-muted-foreground">
                    Tidak ada siswa yang cocok dengan pencarian.
                  </p>
                ) : (
                  filteredModalStudents.map((s) => {
                    const isChecked = activeSelectedIds.includes(s.id);
                    const badgeTone =
                      s.kategori === "Tinggi"
                        ? "danger"
                        : s.kategori === "Rendah"
                          ? "success"
                          : "primary";
                    return (
                      <label
                        key={s.id}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors",
                          isChecked
                            ? "border-primary-300 bg-primary-50/40"
                            : "border-border hover:bg-muted/40",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={() => toggleStudent(s.id)}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-small-medium text-foreground">
                              {s.name}
                            </p>
                            <p className="text-caption text-muted-foreground">
                              {s.id}
                            </p>
                          </div>
                        </div>
                        {s.kategori && (
                          <Badge filled tone={badgeTone} size="sm">
                            {s.kategori}
                          </Badge>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setShowAverage(true);
                setSelectedStudentIds([]);
              }}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => setIsFilterOpen(false)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Filter Data Grafik Fluktuasi</DialogTitle>
            <DialogDescription>
              Pilih rata-rata kelas dan/atau beberapa siswa untuk dibandingkan
              pada grafik.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  checked={showAverage}
                  onCheckedChange={(checked) =>
                    setShowAverage(Boolean(checked))
                  }
                />
                <span className="text-small-strong text-foreground">
                  {averageSeriesLabel}
                </span>
              </div>
              <span className="h-0.5 w-5 bg-foreground" />
            </label>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-small-strong text-foreground">
                  Pilih Siswa ({activeSelectedIds.length}/
                  {studentsWithLikert.length})
                </span>
                <div className="flex items-center gap-2">
                  {activeSelectedIds.length < studentsWithLikert.length && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setSelectedStudentIds(
                          studentsWithLikert.map((s) => s.id),
                        )
                      }
                    >
                      Pilih Semua
                    </Button>
                  )}
                </div>
              </div>

              <SearchInput
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari nama atau ID siswa…"
                aria-label="Cari nama atau ID siswa"
              />

              <div className="flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-1">
                {filteredModalStudents.length === 0 ? (
                  <p className="py-4 text-center text-small text-muted-foreground">
                    Tidak ada siswa yang cocok dengan pencarian.
                  </p>
                ) : (
                  filteredModalStudents.map((s) => {
                    const isChecked = activeSelectedIds.includes(s.id);
                    const badgeTone =
                      s.kategori === "Tinggi"
                        ? "danger"
                        : s.kategori === "Rendah"
                          ? "success"
                          : "primary";
                    return (
                      <label
                        key={s.id}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors",
                          isChecked
                            ? "border-primary-300 bg-primary-50/40"
                            : "border-border hover:bg-muted/40",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={() => toggleStudent(s.id)}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-small-medium text-foreground">
                              {s.name}
                            </p>
                            <p className="text-caption text-muted-foreground">
                              {s.id}
                            </p>
                          </div>
                        </div>
                        {s.kategori && (
                          <Badge filled tone={badgeTone} size="sm">
                            {s.kategori}
                          </Badge>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setShowAverage(true);
                setSelectedStudentIds([]);
              }}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => setIsFilterOpen(false)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="relative rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground">
          <span>{helperText}</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-foreground" />
              {averageSeriesLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-danger-500" />
              Stres Tinggi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-primary-400" />
              Stres Sedang
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-success-600" />
              Stres Rendah
            </span>
          </div>
        </div>

        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={title}
            className="h-auto w-full overflow-visible"
          >
            {/* Grid horizontal skala 1-5 */}
            {LIKERT_VALUES.map((tick) => {
              const gy = toY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={gy}
                    x2={width - padRight}
                    y2={gy}
                    className="stroke-border"
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 10}
                    y={gy + 4}
                    textAnchor="end"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Grid vertikal & label Q1..Qn */}
            {questions.map((q, idx) => {
              const gx = toX(idx);
              return (
                <g key={q.question_index}>
                  <line
                    x1={gx}
                    y1={padTop}
                    x2={gx}
                    y2={height - padBottom}
                    className="stroke-border"
                    strokeWidth={1}
                  />
                  <text
                    x={gx}
                    y={height - padBottom + 18}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px] font-medium"
                  >
                    Q{idx + 1}
                  </text>
                </g>
              );
            })}

            {/* Sumbu utama Y dan X */}
            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={height - padBottom}
              className="stroke-border"
              strokeWidth={1}
            />
            <line
              x1={padLeft}
              y1={height - padBottom}
              x2={width - padRight}
              y2={height - padBottom}
              className="stroke-border"
              strokeWidth={1}
            />

            <text
              x={padLeft + 8}
              y={padTop + 14}
              className="fill-foreground text-[12px] font-semibold"
            >
              {yAxisLabel}
            </text>

            {/* Garis per siswa */}
            {visibleStudents.map((s) => {
              const pts = questions
                .map((q, idx) => {
                  const val = s.likert_answers?.[q.question];
                  if (val === undefined) return null;
                  return {
                    question: q.question,
                    value: val,
                    cx: toX(idx),
                    cy: toY(val),
                  };
                })
                .filter((p): p is NonNullable<typeof p> => p !== null);

              if (pts.length === 0) return null;
              const poly = pts.map((p) => `${p.cx},${p.cy}`).join(" ");

              return (
                <g key={s.id}>
                  <polyline
                    fill="none"
                    points={poly}
                    strokeWidth={2.5}
                    className={cn(
                      studentColorClass(s.kategori).stroke,
                      "opacity-95",
                    )}
                  />
                  {pts.map((p) => (
                    <circle
                      key={`${s.id}-${p.question}`}
                      cx={p.cx}
                      cy={p.cy}
                      r={4.5}
                      className={cn(
                        "cursor-pointer stroke-card stroke-[1.5]",
                        studentColorClass(s.kategori).fill,
                      )}
                      onMouseEnter={() =>
                        setHoveredPoint({
                          seriesLabel: `${s.name} (${s.id})`,
                          question: p.question,
                          value: p.value,
                          cx: p.cx,
                          cy: p.cy,
                        })
                      }
                      onMouseLeave={() => setHoveredPoint(null)}
                    />
                  ))}
                </g>
              );
            })}

            {/* Garis rata-rata kelas */}
            {showAverage && avgPoints.length > 0 && (
              <g>
                <polyline
                  fill="none"
                  points={avgPolyline}
                  strokeWidth={2.5}
                  className="stroke-foreground"
                />
                {avgPoints.map((p) => (
                  <circle
                    key={`avg-${p.question}`}
                    cx={p.cx}
                    cy={p.cy}
                    r={5}
                    tabIndex={0}
                    aria-label={`Rata-rata ${p.question}: ${p.value.toFixed(2)}`}
                    className="cursor-pointer fill-foreground stroke-card stroke-[1.5] outline-none"
                    onMouseEnter={() =>
                      setHoveredPoint({
                        seriesLabel: averageSeriesLabel,
                        question: p.question,
                        value: p.value,
                        cx: p.cx,
                        cy: p.cy,
                      })
                    }
                    onMouseLeave={() => setHoveredPoint(null)}
                    onFocus={() =>
                      setHoveredPoint({
                        seriesLabel: averageSeriesLabel,
                        question: p.question,
                        value: p.value,
                        cx: p.cx,
                        cy: p.cy,
                      })
                    }
                    onBlur={() => setHoveredPoint(null)}
                  />
                ))}
              </g>
            )}
          </svg>

          {hoveredPoint && (
            <div
              className="pointer-events-none absolute z-20 w-60 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover p-2.5 text-popover-foreground shadow-md"
              style={{
                left: `${(hoveredPoint.cx / width) * 100}%`,
                top: `${Math.max(12, ((hoveredPoint.cy - 12) / height) * 100)}%`,
              }}
            >
              <p className="truncate text-small-strong text-foreground">
                {hoveredPoint.seriesLabel}
              </p>
              <p className="mt-0.5 text-caption text-muted-foreground">
                {hoveredPoint.question}
              </p>
              <p className="mt-1 text-caption-strong text-gray-600 tabular-nums">
                {yAxisLabel}: {hoveredPoint.value.toFixed(2)}
              </p>
            </div>
          )}
        </div>

        {/* Legenda ringkas kode Q1..Qn */}
        <div className="mt-3 flex flex-col gap-x-4 gap-y-1 border-t border-border pt-3 text-caption text-muted-foreground">
          {questions.map((q, idx) => (
            <span key={q.question_index}>
              <strong className="text-foreground">Q{idx + 1}:</strong>{" "}
              {q.question}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
