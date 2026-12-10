"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import type { TechnostressStudent } from "./technostress-data";

export interface StressCategoryStudentListProps {
  highStudents: TechnostressStudent[];
  medStudents: TechnostressStudent[];
  lowStudents: TechnostressStudent[];
  title?: string;
  className?: string;
}

export function StressCategoryStudentList({
  highStudents,
  medStudents,
  lowStudents,
  title = "Daftar Siswa Berdasarkan Kategori Interpretasi Pembulatan",
  className,
}: StressCategoryStudentListProps) {
  const categories = [
    {
      key: "high",
      tone: "danger" as const,
      label: "Stres Tinggi",
      rangeLabel: "Skala 4–5 (≥ 3.50)",
      students: highStudents,
    },
    {
      key: "medium",
      tone: "primary" as const,
      label: "Stres Sedang",
      rangeLabel: "Skala 3 (2.50–3.49)",
      students: medStudents,
    },
    {
      key: "low",
      tone: "success" as const,
      label: "Stres Rendah",
      rangeLabel: "Skala 1–2 (< 2.50)",
      students: lowStudents,
    },
  ];

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {title && <h3 className="text-h3 text-foreground">{title}</h3>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {categories.map((cat) => (
          <div
            key={cat.key}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge filled tone={cat.tone}>
                {cat.label}
              </Badge>
              <span className="text-caption text-muted-foreground">
                {cat.rangeLabel}
              </span>
            </div>
            <ul className="flex flex-col gap-1.5 text-small text-foreground">
              {cat.students.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">{s.name}</span>
                  <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                    {s.kalkulasi !== null && s.kalkulasi !== undefined
                      ? s.kalkulasi.toFixed(2)
                      : "-"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
