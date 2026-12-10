"use client";

import * as React from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type {
  QuestionStat,
  StressCategory,
  TechnostressStudent,
} from "./technostress-data";

const LIKERT_VALUES = [1, 2, 3, 4, 5] as const;

export type CorrelationScatterPlotProps = {
  students: TechnostressStudent[];
  questions: QuestionStat[];
  title?: string;
  description?: string;
  yAxisLabel?: string;
  defaultXAxisLabel?: string;
  questionXAxisLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
};

function computePearsonCorrelation(
  points: Array<{ x: number; y: number }>,
): number | null {
  if (points.length < 3) return null;
  const n = points.length;
  const meanX = points.reduce((acc, p) => acc + p.x, 0) / n;
  const meanY = points.reduce((acc, p) => acc + p.y, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return num / denom;
}

function correlationDescription(r: number | null): {
  label: string;
  tone: "danger" | "warning" | "primary" | "success" | "neutral";
} {
  if (r === null) {
    return { label: "Data belum cukup untuk korelasi", tone: "neutral" };
  }
  const abs = Math.abs(r);
  const dir = r < 0 ? "Negatif" : "Positif";
  const strength = abs >= 0.7 ? "Kuat" : abs >= 0.4 ? "Sedang" : "Lemah";
  const tone =
    abs >= 0.7
      ? r < 0
        ? "danger"
        : "success"
      : abs >= 0.4
        ? "primary"
        : "neutral";
  return {
    label: `Korelasi ${dir} ${strength} (r = ${r.toFixed(2)})`,
    tone,
  };
}

export function CorrelationScatterPlot({
  students,
  questions,
  title = "Korelasi Skor Likert vs Tingkat Stres Siswa",
  description = "Setiap titik mewakili satu siswa. Arahkan kursor ke titik untuk melihat nama dan nilai detailnya.",
  yAxisLabel = "Skor Stres",
  defaultXAxisLabel = "Rata-rata Likert (1–5)",
  questionXAxisLabel = "Skor Likert",
  emptyTitle = "Data korelasi belum tersedia",
  emptyDescription = "Diperlukan nilai Likert dan skor kalkulasi siswa untuk memetakan scatter plot korelasi.",
  className,
}: CorrelationScatterPlotProps) {
  const [xMetric, setXMetric] = React.useState<string>("__avg__");
  const [hovered, setHovered] = React.useState<{
    id: string;
    name: string;
    kategori: string;
    x: number;
    y: number;
    cx: number;
    cy: number;
  } | null>(null);

  const selectedQuestion =
    xMetric === "__avg__"
      ? "__avg__"
      : questions.some((q) => q.question === xMetric)
        ? xMetric
        : "__avg__";

  const plotPoints = React.useMemo(() => {
    const raw: Array<{
      id: string;
      name: string;
      kategori: StressCategory | string;
      x: number;
      y: number;
    }> = [];

    for (const s of students) {
      if (s.kalkulasi === null || s.kalkulasi === undefined) continue;
      const xVal =
        selectedQuestion === "__avg__"
          ? s.avg_likert
          : s.likert_answers?.[selectedQuestion];
      if (xVal === null || xVal === undefined) continue;
      raw.push({
        id: s.id,
        name: s.name,
        kategori: s.kategori ?? "Sedang",
        x: xVal,
        y: s.kalkulasi,
      });
    }
    return raw;
  }, [students, selectedQuestion]);

  const rValue = React.useMemo(
    () => computePearsonCorrelation(plotPoints),
    [plotPoints],
  );
  const corrMeta = correlationDescription(rValue);

  // Koordinat SVG (gaya grafik kartesius)
  const width = 720;
  const height = 340;
  const padLeft = 52;
  const padRight = 28;
  const padTop = 28;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minDomain = 0.8;
  const maxDomain = 5.2;
  const toX = (val: number) =>
    padLeft + ((val - minDomain) / (maxDomain - minDomain)) * plotW;
  const toY = (val: number) =>
    padTop + ((maxDomain - val) / (maxDomain - minDomain)) * plotH;

  const dotFillClass = (kat: string) => {
    if (kat === "Tinggi") return "fill-danger-500";
    if (kat === "Rendah") return "fill-success-600";
    return "fill-primary-500";
  };

  const xAxisTitle =
    selectedQuestion === "__avg__" ? defaultXAxisLabel : questionXAxisLabel;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-t border-border pt-5",
        className,
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-h3 text-foreground">{title}</h3>
            <Badge filled tone={corrMeta.tone} size="sm">
              {corrMeta.label}
            </Badge>
          </div>
          <p className="text-small text-muted-foreground">{description}</p>
        </div>

        <div className="w-full sm:w-72">
          <Select
            value={selectedQuestion}
            onValueChange={(val) => {
              if (val) setXMetric(val);
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {selectedQuestion === "__avg__"
                  ? "Sumbu X: Rata-rata Semua Pertanyaan"
                  : `Sumbu X: ${selectedQuestion}`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__avg__">
                Rata-rata Semua Pertanyaan
              </SelectItem>
              {questions.map((q) => (
                <SelectItem key={q.question_index} value={q.question}>
                  {q.question}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {plotPoints.length === 0 ? (
        <Alert filled tone="info" title={emptyTitle}>
          {emptyDescription}
        </Alert>
      ) : (
        <div className="relative rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-caption text-muted-foreground">
            <span>
              {rValue !== null && rValue < -0.3
                ? "Semakin rendah skor Likert (kiri), cenderung semakin tinggi skor stres (atas)."
                : "Sebaran korelasi antara skor Likert (X) dan skor stres (Y)."}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-danger-500" />
                Stres Tinggi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary-500" />
                Stres Sedang
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-success-600" />
                Stres Rendah
              </span>
            </div>
          </div>

          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label="Scatter plot korelasi skor Likert dan tingkat stres siswa"
              className="h-auto w-full overflow-visible"
            >
              {/* Garis grid X & Y */}
              {LIKERT_VALUES.map((tick) => {
                const gx = toX(tick);
                const gy = toY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={gx}
                      y1={padTop}
                      x2={gx}
                      y2={height - padBottom}
                      className="stroke-border"
                      strokeWidth={1}
                    />
                    <line
                      x1={padLeft}
                      y1={gy}
                      x2={width - padRight}
                      y2={gy}
                      className="stroke-border"
                      strokeWidth={1}
                    />
                    <text
                      x={gx}
                      y={height - padBottom + 18}
                      textAnchor="middle"
                      className="fill-muted-foreground text-[11px]"
                    >
                      {tick}
                    </text>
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

              {/* Label Sumbu (gaya kiri atas & kanan bawah) */}
              <text
                x={padLeft + 8}
                y={padTop + 14}
                className="fill-foreground text-[12px] font-semibold"
              >
                {yAxisLabel}
              </text>
              <text
                x={width - padRight - 4}
                y={height - padBottom - 8}
                textAnchor="end"
                className="fill-foreground text-[12px] font-semibold"
              >
                {xAxisTitle}
              </text>

              {/* Titik-titik siswa (tanpa label statis; label hanya saat hover) */}
              {plotPoints.map((pt, idx) => {
                const jitterX = ((idx % 5) - 2) * 0.025;
                const jitterY = ((Math.floor(idx / 5) % 5) - 2) * 0.025;
                const cx = toX(Math.min(5.1, Math.max(0.9, pt.x + jitterX)));
                const cy = toY(Math.min(5.1, Math.max(0.9, pt.y + jitterY)));
                const isHovered = hovered?.id === pt.id;
                return (
                  <circle
                    key={pt.id}
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 7.5 : 5}
                    tabIndex={0}
                    aria-label={`${pt.name}: Likert ${pt.x.toFixed(2)}, Stres ${pt.y.toFixed(2)}`}
                    className={cn(
                      "cursor-pointer stroke-card stroke-[1.5] transition-all outline-none",
                      dotFillClass(pt.kategori),
                      isHovered
                        ? "opacity-100"
                        : "opacity-85 hover:opacity-100",
                    )}
                    onMouseEnter={() => setHovered({ ...pt, cx, cy })}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered({ ...pt, cx, cy })}
                    onBlur={() => setHovered(null)}
                  />
                );
              })}
            </svg>

            {/* Tooltip label hanya muncul saat hover/focus dot */}
            {hovered && (
              <div
                className="pointer-events-none absolute z-20 w-56 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover p-2.5 text-popover-foreground shadow-md"
                style={{
                  left: `${(hovered.cx / width) * 100}%`,
                  top: `${Math.max(12, ((hovered.cy - 12) / height) * 100)}%`,
                }}
              >
                <p className="truncate text-small-strong text-foreground">
                  {hovered.name}
                </p>
                <p className="text-caption text-muted-foreground">
                  {hovered.id} · Stres {hovered.kategori}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-caption-strong tabular-nums">
                  <span>Likert: {hovered.x.toFixed(2)}</span>
                  <span>Stres: {hovered.y.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
