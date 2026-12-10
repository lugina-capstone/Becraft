import type { SearchParams } from "@/app/(app)/_components/href";
import { param } from "@/app/(app)/_components/href";
import type { KkmStatus } from "@/lib/event-results";

export type ReportWorkFilter = "semua" | "selesai" | "belum";
export type ReportGradeFilter = "semua" | "sudah" | "belum";
export type ReportSurveyFilter = "semua" | "terkirim" | "belum";

export interface ReportFilterParams {
  peserta: string;
  milestone: string;
  pengerjaan: ReportWorkFilter;
  penilaian: ReportGradeFilter;
  survei: ReportSurveyFilter;
}

export interface ReportMilestoneLike {
  id: string;
  order: number;
  title: string;
}

export interface ReportCellLike {
  milestone: ReportMilestoneLike;
  latest: {
    status?: string;
    grade?: {
      score: number;
      totalScore?: number;
      maxScore?: number;
      feedback?: string | null;
      grader?: { name: string } | null;
    } | null;
  } | null;
  hasSurvey: boolean;
  response: { submittedAt?: Date } | null;
  instrument: number | null;
}

export interface ReportRowLike {
  userId: string;
  name: string;
  email: string;
  team: string | null;
  certificate: string | null;
  cells: ReportCellLike[];
  submitted: number;
  graded: number;
  surveysDone: number;
  final: number | null;
  kkmStatus: KkmStatus;
}

export interface ScopedReportRow<
  R extends ReportRowLike = ReportRowLike,
  C extends ReportCellLike = R["cells"][number],
> {
  row: R;
  scopedCells: C[];
  scopedSubmitted: number;
  scopedGraded: number;
  scopedDone: number;
  scopedSurveysRequired: number;
  scopedSurveysDone: number;
  scopedProgressPct: number;
}

export interface MilestoneAverageSummary {
  milestoneId: string;
  order: number;
  title: string;
  avgScore: number | null;
  gradedCount: number;
  submittedCount: number;
  surveyDoneCount: number;
}

export interface ReportSummaryMetrics {
  participantCount: number;
  totalTasks: number;
  completedTasks: number;
  avgProgressPct: number;
  avgFinalScore: number | null;
  completeFinalCount: number;
  passedCount: number;
  belowCount: number;
  pendingCount: number;
  milestoneAverages: MilestoneAverageSummary[];
}

export const WORK_FILTER_LABELS: Record<ReportWorkFilter, string> = {
  semua: "Semua status pengerjaan",
  selesai: "Semua selesai",
  belum: "Belum selesai",
};

export const GRADE_FILTER_LABELS: Record<ReportGradeFilter, string> = {
  semua: "Semua status penilaian",
  sudah: "Sudah dinilai",
  belum: "Belum dinilai lengkap",
};

export const SURVEY_FILTER_LABELS: Record<ReportSurveyFilter, string> = {
  semua: "Semua status survei",
  terkirim: "Survei terkirim",
  belum: "Survei belum diisi",
};

function parseEnum<T extends string>(
  raw: string,
  allowed: readonly T[],
  fallback: T,
): T {
  return (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

/** Membaca 5 filter laporan dari Next.js `searchParams`. */
export function parseReportFilters(sp: SearchParams): ReportFilterParams {
  return {
    peserta: param(sp, "peserta"),
    milestone: param(sp, "milestone"),
    pengerjaan: parseEnum(
      param(sp, "pengerjaan"),
      ["semua", "selesai", "belum"],
      "semua",
    ),
    penilaian: parseEnum(
      param(sp, "penilaian"),
      ["semua", "sudah", "belum"],
      "semua",
    ),
    survei: parseEnum(
      param(sp, "survei"),
      ["semua", "terkirim", "belum"],
      "semua",
    ),
  };
}

/** Membaca 5 filter laporan dari `URLSearchParams` (untuk Route Handler ekspor). */
export function parseReportFiltersFromUrl(
  params: URLSearchParams,
): ReportFilterParams {
  return parseReportFilters({
    peserta: params.get("peserta") ?? undefined,
    milestone: params.get("milestone") ?? undefined,
    pengerjaan: params.get("pengerjaan") ?? undefined,
    penilaian: params.get("penilaian") ?? undefined,
    survei: params.get("survei") ?? undefined,
  });
}

/** Mengubah filter laporan menjadi query string (tanpa nilai bawaan). */
export function reportFilterQuery(
  eventId: string,
  filters: ReportFilterParams,
  extra?: Record<string, string | number | null>,
): string {
  const query = new URLSearchParams();
  query.set("acara", eventId);
  if (filters.peserta) query.set("peserta", filters.peserta);
  if (filters.milestone) query.set("milestone", filters.milestone);
  if (filters.pengerjaan !== "semua")
    query.set("pengerjaan", filters.pengerjaan);
  if (filters.penilaian !== "semua") query.set("penilaian", filters.penilaian);
  if (filters.survei !== "semua") query.set("survei", filters.survei);
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value === null || value === "") query.delete(key);
      else query.set(key, String(value));
    }
  }
  return query.toString();
}

/** Ringkasan tekstual cakupan filter aktif untuk tajuk laporan & berkas ekspor. */
export function summarizeReportFilters(
  filters: ReportFilterParams,
  participants: readonly { userId: string; name: string }[],
  milestones: readonly ReportMilestoneLike[],
) {
  const participant = filters.peserta
    ? participants.find((p) => p.userId === filters.peserta)
    : null;
  const milestone = filters.milestone
    ? milestones.find((m) => m.id === filters.milestone)
    : null;

  const parts: string[] = [
    participant ? participant.name : "Semua peserta",
    milestone ? `Milestone ${milestone.order}` : "Semua milestone",
  ];
  if (filters.pengerjaan !== "semua") {
    parts.push(WORK_FILTER_LABELS[filters.pengerjaan]);
  }
  if (filters.penilaian !== "semua") {
    parts.push(GRADE_FILTER_LABELS[filters.penilaian]);
  }
  if (filters.survei !== "semua") {
    parts.push(SURVEY_FILTER_LABELS[filters.survei]);
  }
  const hasActiveFilters = Boolean(
    participant ||
    milestone ||
    filters.pengerjaan !== "semua" ||
    filters.penilaian !== "semua" ||
    filters.survei !== "semua",
  );
  return {
    summaryText: parts.join(" | "),
    hasActiveFilters,
    activeCount:
      (participant ? 1 : 0) +
      (milestone ? 1 : 0) +
      (filters.pengerjaan !== "semua" ? 1 : 0) +
      (filters.penilaian !== "semua" ? 1 : 0) +
      (filters.survei !== "semua" ? 1 : 0),
  };
}

/** Menerapkan 5 kriteria filter ke hasil acara dan menghitung ulang ringkasan KPI & rata-rata. */
export function applyReportFilters<
  M extends ReportMilestoneLike,
  R extends ReportRowLike,
>(milestones: readonly M[], rows: readonly R[], filters: ReportFilterParams) {
  const matchedMilestone = filters.milestone
    ? milestones.find((m) => m.id === filters.milestone)
    : undefined;
  const visibleMilestones: M[] = matchedMilestone
    ? [matchedMilestone]
    : [...milestones];
  const visibleIds = new Set(visibleMilestones.map((m) => m.id));

  const validParticipantId =
    filters.peserta && rows.some((r) => r.userId === filters.peserta)
      ? filters.peserta
      : "";

  const scopedAll: ScopedReportRow<R, R["cells"][number]>[] = rows.map(
    (row) => {
      const scopedCells = row.cells.filter((c) =>
        visibleIds.has(c.milestone.id),
      ) as R["cells"][number][];
      const scopedSubmitted = scopedCells.filter((c) => c.latest).length;
      const scopedGraded = scopedCells.filter((c) => c.latest?.grade).length;
      const scopedDone = scopedCells.filter(
        (c) => c.latest && (!c.hasSurvey || c.response),
      ).length;
      const scopedSurveysRequired = scopedCells.filter(
        (c) => c.hasSurvey,
      ).length;
      const scopedSurveysDone = scopedCells.filter(
        (c) => c.hasSurvey && c.response,
      ).length;
      const scopedProgressPct =
        scopedCells.length === 0
          ? 0
          : Math.round((scopedDone / scopedCells.length) * 100);
      return {
        row,
        scopedCells,
        scopedSubmitted,
        scopedGraded,
        scopedDone,
        scopedSurveysRequired,
        scopedSurveysDone,
        scopedProgressPct,
      };
    },
  );

  const filteredRows = scopedAll.filter((entry) => {
    if (validParticipantId && entry.row.userId !== validParticipantId) {
      return false;
    }
    if (filters.pengerjaan === "selesai") {
      if (
        entry.scopedCells.length === 0 ||
        entry.scopedDone < entry.scopedCells.length
      ) {
        return false;
      }
    } else if (filters.pengerjaan === "belum") {
      if (entry.scopedDone >= entry.scopedCells.length) {
        return false;
      }
    }
    if (filters.penilaian === "sudah") {
      if (
        entry.scopedCells.length === 0 ||
        entry.scopedGraded < entry.scopedCells.length
      ) {
        return false;
      }
    } else if (filters.penilaian === "belum") {
      if (entry.scopedGraded >= entry.scopedCells.length) {
        return false;
      }
    }
    if (filters.survei === "terkirim") {
      if (
        entry.scopedSurveysRequired === 0 ||
        entry.scopedSurveysDone < entry.scopedSurveysRequired
      ) {
        return false;
      }
    } else if (filters.survei === "belum") {
      if (
        entry.scopedSurveysRequired === 0 ||
        entry.scopedSurveysDone >= entry.scopedSurveysRequired
      ) {
        return false;
      }
    }
    return true;
  });

  const participantCount = filteredRows.length;
  const totalTasks = participantCount * visibleMilestones.length;
  const completedTasks = filteredRows.reduce((sum, r) => sum + r.scopedDone, 0);
  const avgProgressPct =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const finals = filteredRows.flatMap((r) =>
    r.row.final === null ? [] : [r.row.final],
  );
  const avgFinalScore =
    finals.length === 0
      ? null
      : finals.reduce((sum, v) => sum + v, 0) / finals.length;
  const passedCount = filteredRows.filter(
    (r) => r.row.kkmStatus === "lulus",
  ).length;
  const belowCount = filteredRows.filter(
    (r) => r.row.kkmStatus === "bawah",
  ).length;
  const pendingCount = participantCount - passedCount - belowCount;

  const milestoneAverages: MilestoneAverageSummary[] = visibleMilestones.map(
    (m, index) => {
      const scores: number[] = [];
      let submittedCount = 0;
      let surveyDoneCount = 0;
      for (const entry of filteredRows) {
        const cell = entry.scopedCells[index];
        if (!cell) continue;
        if (cell.latest) submittedCount++;
        if (cell.response) surveyDoneCount++;
        if (cell.latest?.grade) scores.push(cell.latest.grade.score);
      }
      return {
        milestoneId: m.id,
        order: m.order,
        title: m.title,
        avgScore:
          scores.length === 0
            ? null
            : scores.reduce((sum, v) => sum + v, 0) / scores.length,
        gradedCount: scores.length,
        submittedCount,
        surveyDoneCount,
      };
    },
  );

  const summary: ReportSummaryMetrics = {
    participantCount,
    totalTasks,
    completedTasks,
    avgProgressPct,
    avgFinalScore,
    completeFinalCount: finals.length,
    passedCount,
    belowCount,
    pendingCount,
    milestoneAverages,
  };

  return {
    visibleMilestones,
    filteredRows,
    summary,
  };
}
