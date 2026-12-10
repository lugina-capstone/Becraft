"use client";

import * as React from "react";
import { ChevronDownIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import type { QuestionStat, ScatterAggregatedPoint } from "./technostress-data";

const LIKERT_VALUES = [1, 2, 3, 4, 5] as const;

export interface QuestionDistributionRecapProps {
  questions: QuestionStat[];
  scatterPoints: ScatterAggregatedPoint[];
  title?: string;
  averageLabel?: string;
  scaleLabelPrefix?: string;
  studentCountUnit?: string;
  className?: string;
}

export function QuestionDistributionRecap({
  questions,
  scatterPoints,
  title = "Rekap Distribusi Nilai & Nama Siswa per Pertanyaan",
  averageLabel = "Rata-rata",
  scaleLabelPrefix = "Skala",
  studentCountUnit = "siswa",
  className,
}: QuestionDistributionRecapProps) {
  const [openScales, setOpenScales] = React.useState<Record<string, boolean>>(
    {},
  );

  const toggleScale = (key: string) => {
    setOpenScales((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-border pt-5",
        className,
      )}
    >
      <h3 className="text-h3 text-foreground">{title}</h3>
      <div className="flex flex-col gap-4">
        {questions.map((q) => (
          <div
            key={q.question_index}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-body-strong text-foreground">{q.question}</p>
              <Badge
                filled
                tone={
                  q.average_score !== null && q.average_score < 3
                    ? "danger"
                    : q.average_score !== null && q.average_score < 4
                      ? "warning"
                      : "success"
                }
                size="sm"
              >
                {averageLabel}{" "}
                {q.average_score !== null ? q.average_score.toFixed(2) : "-"}
              </Badge>
            </div>

            <div className="flex flex-wrap items-start gap-2">
              {LIKERT_VALUES.map((val) => {
                const pt = scatterPoints.find(
                  (p) => p.question === q.question && p.likert_value === val,
                );
                const count = pt?.count ?? q.distribution[String(val)] ?? 0;
                const scaleKey = `${q.question_index}-${val}`;
                const hasStudents = Boolean(pt && pt.students.length > 0);
                const isOpen = Boolean(openScales[scaleKey]);
                return (
                  <div
                    key={val}
                    className="flex min-w-44 flex-1 flex-col rounded-lg border border-border/60 bg-muted/40 text-small"
                  >
                    <button
                      type="button"
                      disabled={!hasStudents}
                      aria-expanded={hasStudents ? isOpen : undefined}
                      onClick={() => {
                        if (hasStudents) toggleScale(scaleKey);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors focus-visible:shadow-focus-ring",
                        hasStudents
                          ? "cursor-pointer hover:bg-muted/70"
                          : "cursor-default",
                      )}
                    >
                      <span className="font-medium text-foreground">
                        {scaleLabelPrefix} {val}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-caption-strong text-muted-foreground tabular-nums">
                        {count} {studentCountUnit} (
                        {pt ? `${pt.percentage}%` : "0%"})
                        {hasStudents && (
                          <ChevronDownIcon
                            aria-hidden="true"
                            className={cn(
                              "size-4 shrink-0 transition-transform",
                              isOpen && "rotate-180",
                            )}
                          />
                        )}
                      </span>
                    </button>
                    {isOpen && pt && pt.students.length > 0 && (
                      <p className="border-t border-border/60 px-3 py-2 text-caption text-muted-foreground">
                        {pt.students.join(", ")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
