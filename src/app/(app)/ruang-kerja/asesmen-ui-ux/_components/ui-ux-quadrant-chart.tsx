"use client";

import * as React from "react";

import { Alert } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { UiUxQuadrant, UiUxStudentRow } from "./ui-ux-data";

export interface UiUxQuadrantChartProps {
  students: UiUxStudentRow[];
  thresholdLabel?: string;
  className?: string;
}

const QUADRANT_CONFIGS: Array<{
  key: UiUxQuadrant;
  title: string;
  subtitle: string;
  character: string;
  bgClass: string;
  badgeClass: string;
  dotColorClass: string;
  pointFillClass: string;
}> = [
  {
    key: "Unggul",
    title: "KUADRAN I: UNGGUL",
    subtitle: "Kesiapan Industri Tinggi",
    character:
      "Karakter: Mandiri, fast-learner, penguasaan Design System matang. Siap DUDI & project lead.",
    bgClass: "bg-success-50/70",
    badgeClass: "bg-success-100 text-success-700",
    dotColorClass: "bg-success-600",
    pointFillClass: "bg-success-600",
  },
  {
    key: "Potensial",
    title: "KUADRAN II: POTENSIAL",
    subtitle: "Keahlian Tinggi, Stres Tinggi",
    character:
      "Karakter: Portofolio visual mengkilap tapi rentan burnout teknologis. Butuh manajemen waktu sprint.",
    bgClass: "bg-primary-50/70",
    badgeClass: "bg-primary-100 text-primary-700",
    dotColorClass: "bg-primary-500",
    pointFillClass: "bg-primary-500",
  },
  {
    key: "Adaptif",
    title: "KUADRAN III: ADAPTIF",
    subtitle: "Beban Rendah, Skill Awal",
    character:
      "Karakter: Nyaman belajar & santai, butuh akselerasi kurikulum Figma & wireframing intensif.",
    bgClass: "bg-warning-50/70",
    badgeClass: "bg-warning-100 text-warning-700",
    dotColorClass: "bg-warning-500",
    pointFillClass: "bg-warning-500",
  },
  {
    key: "Rentan",
    title: "KUADRAN IV: RENTAN",
    subtitle: "Perlu Intervensi Guru & BK",
    character:
      "Karakter: Menghadapi cognitive overload software dan kecemasan tinggi. Prioritas remedial.",
    bgClass: "bg-danger-50/70",
    badgeClass: "bg-danger-100 text-danger-700",
    dotColorClass: "bg-danger-500",
    pointFillClass: "bg-danger-500",
  },
];

export function UiUxQuadrantChart({
  students,
  thresholdLabel = "Ambang Batas Technostress Sehat (50.0)",
  className,
}: UiUxQuadrantChartProps) {
  const [hoveredStudent, setHoveredStudent] =
    React.useState<UiUxStudentRow | null>(null);

  const hasQuadrantData = students.some((s) => s.quadrant !== null);

  if (!hasQuadrantData) {
    return (
      <Card className={cn(className)}>
        <CardContent className="p-4 sm:p-5">
          <Alert
            filled
            tone="info"
            title="Pemetaan Kuadran I–IV belum tersedia di mode live"
          >
            Endpoint <code>/api/v1/assessments/ui-ux</code> belum mengekspor
            skor kesiapan psikologis, sehingga pengelompokan Kuadran I–IV tidak
            ditampilkan agar tidak memakai data dummy.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(className)}>
      <CardContent className="p-4 sm:p-5">
        <div className="relative grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
          {/* Garis sumbu horizontal & vertikal pada desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 border-l border-dashed border-border lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-px -translate-y-1/2 border-t border-dashed border-border lg:block"
          />
          <span className="pointer-events-none absolute top-1/2 left-3 z-10 hidden -translate-y-1/2 rounded bg-card/90 px-2 py-0.5 text-caption text-muted-foreground lg:inline-block">
            {thresholdLabel}
          </span>

          {QUADRANT_CONFIGS.map((cfg) => {
            const qStudents = students.filter((s) => s.quadrant === cfg.key);
            const displayDots = qStudents.slice(0, 6);
            return (
              <div
                key={cfg.key}
                className={cn(
                  "flex min-h-64 flex-col justify-between gap-3 rounded-xl border border-border/60 p-4",
                  cfg.bgClass,
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-caption-strong",
                      cfg.badgeClass,
                    )}
                  >
                    <span
                      className={cn("size-2 rounded-full", cfg.dotColorClass)}
                    />
                    {cfg.title} ({qStudents.length} SISWA)
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {cfg.subtitle}
                  </span>
                </div>

                <div className="relative my-1 h-32 w-full">
                  {displayDots.map((student) => {
                    const isHovered =
                      hoveredStudent?.participantRef === student.participantRef;
                    return (
                      <div
                        key={student.participantRef}
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${Math.min(88, Math.max(12, student.plotX ?? 50))}%`,
                          bottom: `${Math.min(82, Math.max(12, student.plotY ?? 50))}%`,
                        }}
                      >
                        <button
                          type="button"
                          onMouseEnter={() => setHoveredStudent(student)}
                          onMouseLeave={() => setHoveredStudent(null)}
                          onFocus={() => setHoveredStudent(student)}
                          onBlur={() => setHoveredStudent(null)}
                          aria-label={`${student.name}: Skor UI/UX ${student.uiUxScore}, Kesiapan ${student.psychReadiness}`}
                          className={cn(
                            "size-3.5 rounded-full ring-2 ring-card transition-transform hover:scale-125 focus-visible:shadow-focus-ring",
                            cfg.pointFillClass,
                          )}
                        />
                        <span className="pointer-events-none ml-1.5 text-[11px] font-medium whitespace-nowrap text-foreground">
                          {student.shortName}
                        </span>
                        {isHovered && (
                          <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-48 -translate-x-1/2 rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-md">
                            <p className="truncate text-small-strong text-foreground">
                              {student.name}
                            </p>
                            <p className="text-caption text-muted-foreground">
                              {student.kelas} · Skor UI/UX: {student.uiUxScore}
                            </p>
                            <p className="text-caption text-muted-foreground">
                              Psikologis: {student.psychReadiness}/100 (
                              {student.psychLabel})
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="text-caption leading-relaxed text-muted-foreground">
                  {cfg.character}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
