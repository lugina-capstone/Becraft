"use client";

import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import type { QuestionStat, ScatterAggregatedPoint } from "./technostress-data";

const LIKERT_VALUES = [1, 2, 3, 4, 5] as const;

const LIKERT_TONE_CLASSES: Record<number, string> = {
  1: "bg-danger-600 text-inverse",
  2: "bg-danger-500 text-inverse",
  3: "bg-primary-500 text-inverse",
  4: "bg-success-500 text-inverse",
  5: "bg-success-600 text-inverse",
};

function likertToneClass(val: number): string {
  return LIKERT_TONE_CLASSES[val] ?? "bg-primary-500 text-inverse";
}

export interface LikertScatterPlotProps {
  questions: QuestionStat[];
  scatterPoints: ScatterAggregatedPoint[];
  questionColumnLabel?: string;
  scaleLabelPrefix?: string;
  averageLabel?: string;
  studentCountUnit?: string;
  selectedListLabel?: string;
  helperText?: string;
  className?: string;
}

export function LikertScatterPlot({
  questions,
  scatterPoints,
  questionColumnLabel = "Pertanyaan",
  scaleLabelPrefix = "Skala",
  averageLabel = "Rata-rata",
  studentCountUnit = "siswa",
  selectedListLabel = "Daftar siswa",
  helperText = "Klik atau arahkan kursor ke titik jumlah siswa untuk melihat persentase dan daftar nama siswa per skala (1 = paling jelek/kurang, 5 = paling bagus).",
  className,
}: LikertScatterPlotProps) {
  const [activePoint, setActivePoint] =
    React.useState<ScatterAggregatedPoint | null>(null);
  const [hoveredPoint, setHoveredPoint] = React.useState<{
    point: ScatterAggregatedPoint;
    left: number;
    top: number;
    placeBelow: boolean;
  } | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);

  const handlePointHover = (
    pt: ScatterAggregatedPoint,
    target: HTMLElement,
  ) => {
    const card = cardRef.current;
    if (!card) return;
    const cardRect = card.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const rawLeft = targetRect.left - cardRect.left + targetRect.width / 2;
    const clampedLeft = Math.min(
      Math.max(rawLeft, 136),
      Math.max(136, cardRect.width - 136),
    );
    const spaceAbove = targetRect.top - cardRect.top;
    const placeBelow = spaceAbove < 96;
    const top = placeBelow
      ? targetRect.bottom - cardRect.top + 8
      : targetRect.top - cardRect.top - 8;
    setHoveredPoint({ point: pt, left: clampedLeft, top, placeBelow });
  };

  const maxCount = Math.max(...scatterPoints.map((p) => p.count), 1);

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div
        ref={cardRef}
        className="relative rounded-xl border border-border bg-card p-4"
      >
        <div className="overflow-x-auto">
          <div className="min-w-135">
            {/* Header Skala X */}
            <div className="grid grid-cols-[minmax(180px,1.5fr)_repeat(5,minmax(56px,1fr))] items-center gap-2 border-b border-border pb-2 text-center text-caption-strong text-muted-foreground">
              <span className="text-left">{questionColumnLabel}</span>
              {LIKERT_VALUES.map((val) => (
                <span key={val}>
                  {scaleLabelPrefix} {val}
                </span>
              ))}
            </div>

            <div className="divide-y divide-border">
              {questions.map((q) => (
                <div
                  key={q.question_index}
                  className="grid grid-cols-[minmax(180px,1.5fr)_repeat(5,minmax(56px,1fr))] items-center gap-2 py-2.5"
                >
                  <div className="pr-2">
                    <p className="text-small-medium text-foreground">
                      {q.question}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {averageLabel}:{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {q.average_score !== null
                          ? q.average_score.toFixed(2)
                          : "-"}
                      </span>
                    </p>
                  </div>

                  {LIKERT_VALUES.map((val) => {
                    const pt: ScatterAggregatedPoint = scatterPoints.find(
                      (p) =>
                        p.question === q.question && p.likert_value === val,
                    ) ?? {
                      question_index: q.question_index,
                      question: q.question,
                      likert_value: val,
                      count: 0,
                      percentage: 0,
                      students: [],
                    };
                    const sizePx = Math.round(24 + (pt.count / maxCount) * 18);
                    const isSelected =
                      activePoint?.question === pt.question &&
                      activePoint?.likert_value === pt.likert_value;
                    return (
                      <div key={val} className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => setActivePoint(isSelected ? null : pt)}
                          onMouseEnter={(e) =>
                            handlePointHover(pt, e.currentTarget)
                          }
                          onMouseLeave={() => setHoveredPoint(null)}
                          onFocus={(e) => handlePointHover(pt, e.currentTarget)}
                          onBlur={() => setHoveredPoint(null)}
                          aria-label={`${q.question} · ${scaleLabelPrefix} ${val}: ${pt.count} ${studentCountUnit} (${pt.percentage}%)`}
                          style={{ width: sizePx, height: sizePx }}
                          className={cn(
                            "flex items-center justify-center rounded-full text-caption-strong transition-transform hover:scale-110 focus-visible:shadow-focus-ring",
                            pt.count === 0
                              ? "bg-muted text-muted-foreground"
                              : likertToneClass(val),
                            isSelected &&
                              "ring-2 ring-primary-500 ring-offset-2",
                          )}
                        >
                          {pt.count}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {hoveredPoint && (
          <div
            className={cn(
              "pointer-events-none absolute z-20 w-64 -translate-x-1/2 rounded-lg border border-border bg-popover p-2.5 text-popover-foreground shadow-md",
              !hoveredPoint.placeBelow && "-translate-y-full",
            )}
            style={{
              left: hoveredPoint.left,
              top: hoveredPoint.top,
            }}
          >
            <p className="text-small-strong text-foreground">
              {scaleLabelPrefix} {hoveredPoint.point.likert_value} ·{" "}
              {hoveredPoint.point.count} {studentCountUnit} (
              {hoveredPoint.point.percentage}%)
            </p>
            {hoveredPoint.point.students.length > 0 && (
              <p className="mt-1 text-caption text-foreground">
                <span className="font-medium">{selectedListLabel}:</span>{" "}
                {hoveredPoint.point.students.join(", ")}
              </p>
            )}
          </div>
        )}
      </div>

      {activePoint ? (
        <div className="rounded-xl border border-primary-200 bg-primary-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-small-strong text-primary-700">
              {activePoint.question} · {scaleLabelPrefix}{" "}
              {activePoint.likert_value}
            </p>
            <Badge filled tone="primary" size="sm">
              {activePoint.count} {studentCountUnit} ({activePoint.percentage}%)
            </Badge>
          </div>
          <p className="mt-2 text-small text-foreground">
            <span className="font-medium">{selectedListLabel}:</span>{" "}
            {activePoint.students.length > 0
              ? activePoint.students.join(", ")
              : "-"}
          </p>
        </div>
      ) : (
        <p className="text-caption text-muted-foreground">{helperText}</p>
      )}
    </div>
  );
}
