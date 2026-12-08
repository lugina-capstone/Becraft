export type UiUxQuadrant = "Unggul" | "Potensial" | "Adaptif" | "Rentan";

export type UiUxAssessmentItem = {
  participantRef: string;
  eventId: string;
  eventName: string;
  assignmentId: string;
  assignmentName: string;
  score: number;
  kkm: number | null;
  assignedAt: string | null;
};

export type UiUxRubricCriterion = {
  criterionId: string;
  criterionName: string;
  order: number;
  score: number;
  maxScore: number;
};

export type UiUxRubricItem = UiUxAssessmentItem & {
  criteria: UiUxRubricCriterion[];
};

export type UiUxApiSummaryResponse = {
  status: string;
  data: UiUxAssessmentItem[];
  pagination: { nextCursor: string | null };
};

export type UiUxApiRubricResponse = {
  status: string;
  data: UiUxRubricItem[];
  pagination: { nextCursor: string | null };
};

export type UiUxStudentRow = {
  participantRef: string;
  name: string;
  shortName: string;
  kelas: string;
  uiUxScore: number;
  psychReadiness: number;
  psychLabel: "Terkendali" | "Waspada" | "Rentan";
  quadrant: UiUxQuadrant;
  plotX: number;
  plotY: number;
};

export type UiUxRubricStat = {
  criterionId: string;
  order: number;
  criterionName: string;
  percentage: number;
  qualityLabel: "Sangat Baik" | "Baik" | "Cukup" | "Perlu Bimbingan";
};

export type UiUxRecommendation = {
  priority: number;
  quadrant: UiUxQuadrant;
  count: number;
  title: string;
  description: string;
};

export type UiUxDashboardData = {
  source: "api" | "dummy";
  sourceNote: string;
  averageUiUxScore: number;
  averagePsychReadiness: number;
  totalStudents: number;
  urgentCount: number;
  urgentNote: string;
  quadrantCounts: Record<UiUxQuadrant, { count: number; pct: number }>;
  students: UiUxStudentRow[];
  rubricStats: UiUxRubricStat[];
  recommendations: UiUxRecommendation[];
};

export const QUADRANT_BADGE_TONE: Record<
  UiUxQuadrant,
  "success" | "primary" | "warning" | "danger"
> = {
  Unggul: "success",
  Potensial: "primary",
  Adaptif: "warning",
  Rentan: "danger",
};

const DUMMY_STUDENTS_SEED: Array<{
  ref: string;
  name: string;
  shortName: string;
  kelas: string;
  uiUxScore: number;
  psychReadiness: number;
  quadrant: UiUxQuadrant;
  plotX: number;
  plotY: number;
}> = [
  // Kuadran I: Unggul (11 siswa)
  {
    ref: "p_unggul_01",
    name: "Vina Kartika",
    shortName: "Vina K.",
    kelas: "XII RPL 1",
    uiUxScore: 91,
    psychReadiness: 82,
    quadrant: "Unggul",
    plotX: 72,
    plotY: 82,
  },
  {
    ref: "p_unggul_02",
    name: "Indah Lestari",
    shortName: "Indah L.",
    kelas: "XII RPL 1",
    uiUxScore: 89,
    psychReadiness: 78,
    quadrant: "Unggul",
    plotX: 84,
    plotY: 72,
  },
  {
    ref: "p_unggul_03",
    name: "Tiara Sari",
    shortName: "Tiara S.",
    kelas: "XII RPL 2",
    uiUxScore: 88,
    psychReadiness: 74,
    quadrant: "Unggul",
    plotX: 60,
    plotY: 66,
  },
  {
    ref: "p_unggul_04",
    name: "Bayu Pratama",
    shortName: "Bayu P.",
    kelas: "XII RPL 1",
    uiUxScore: 86,
    psychReadiness: 68,
    quadrant: "Unggul",
    plotX: 52,
    plotY: 44,
  },
  {
    ref: "p_unggul_05",
    name: "Naufal Ramadhan",
    shortName: "Naufal R.",
    kelas: "XII RPL 2",
    uiUxScore: 87,
    psychReadiness: 66,
    quadrant: "Unggul",
    plotX: 67,
    plotY: 36,
  },
  {
    ref: "p_unggul_06",
    name: "Siti Mulyani",
    shortName: "Siti M.",
    kelas: "XII RPL 1",
    uiUxScore: 90,
    psychReadiness: 71,
    quadrant: "Unggul",
    plotX: 76,
    plotY: 50,
  },
  {
    ref: "p_unggul_07",
    name: "Andi Wijaya",
    shortName: "Andi W.",
    kelas: "XII RPL 2",
    uiUxScore: 85,
    psychReadiness: 73,
    quadrant: "Unggul",
    plotX: 58,
    plotY: 55,
  },
  {
    ref: "p_unggul_08",
    name: "Rani Puspita",
    shortName: "Rani P.",
    kelas: "XII RPL 1",
    uiUxScore: 92,
    psychReadiness: 77,
    quadrant: "Unggul",
    plotX: 80,
    plotY: 62,
  },
  {
    ref: "p_unggul_09",
    name: "Fajar Nugroho",
    shortName: "Fajar N.",
    kelas: "XII RPL 2",
    uiUxScore: 86,
    psychReadiness: 70,
    quadrant: "Unggul",
    plotX: 64,
    plotY: 48,
  },
  {
    ref: "p_unggul_10",
    name: "Dewi Anggraini",
    shortName: "Dewi A.",
    kelas: "XII RPL 1",
    uiUxScore: 88,
    psychReadiness: 75,
    quadrant: "Unggul",
    plotX: 71,
    plotY: 60,
  },
  {
    ref: "p_unggul_11",
    name: "Bagus Santoso",
    shortName: "Bagus S.",
    kelas: "XII RPL 2",
    uiUxScore: 84,
    psychReadiness: 69,
    quadrant: "Unggul",
    plotX: 55,
    plotY: 38,
  },

  // Kuadran II: Potensial (7 siswa)
  {
    ref: "p_potensial_01",
    name: "Zahra Aulia",
    shortName: "Zahra A.",
    kelas: "XII RPL 1",
    uiUxScore: 87,
    psychReadiness: 61,
    quadrant: "Potensial",
    plotX: 54,
    plotY: 66,
  },
  {
    ref: "p_potensial_02",
    name: "Gita Permata",
    shortName: "Gita P.",
    kelas: "XII RPL 2",
    uiUxScore: 84,
    psychReadiness: 58,
    quadrant: "Potensial",
    plotX: 43,
    plotY: 52,
  },
  {
    ref: "p_potensial_03",
    name: "Annisa Fitri",
    shortName: "Annisa F.",
    kelas: "XII RPL 1",
    uiUxScore: 82,
    psychReadiness: 56,
    quadrant: "Potensial",
    plotX: 35,
    plotY: 46,
  },
  {
    ref: "p_potensial_04",
    name: "Kevin Maulana",
    shortName: "Kevin M.",
    kelas: "XII RPL 2",
    uiUxScore: 83,
    psychReadiness: 55,
    quadrant: "Potensial",
    plotX: 48,
    plotY: 44,
  },
  {
    ref: "p_potensial_05",
    name: "Cindy Aprilia",
    shortName: "Cindy A.",
    kelas: "XII RPL 1",
    uiUxScore: 86,
    psychReadiness: 59,
    quadrant: "Potensial",
    plotX: 66,
    plotY: 50,
  },
  {
    ref: "p_potensial_06",
    name: "Ahmad Rizky",
    shortName: "Ahmad R.",
    kelas: "XII RPL 2",
    uiUxScore: 85,
    psychReadiness: 53,
    quadrant: "Potensial",
    plotX: 46,
    plotY: 28,
  },
  {
    ref: "p_potensial_07",
    name: "Dina Safitri",
    shortName: "Dina S.",
    kelas: "XII RPL 1",
    uiUxScore: 83,
    psychReadiness: 57,
    quadrant: "Potensial",
    plotX: 59,
    plotY: 56,
  },

  // Kuadran III: Adaptif (8 siswa)
  {
    ref: "p_adaptif_01",
    name: "Eko Wahyudi",
    shortName: "Eko W.",
    kelas: "XII RPL 2",
    uiUxScore: 76,
    psychReadiness: 67,
    quadrant: "Adaptif",
    plotX: 54,
    plotY: 64,
  },
  {
    ref: "p_adaptif_02",
    name: "Rina Marlina",
    shortName: "Rina M.",
    kelas: "XII RPL 1",
    uiUxScore: 74,
    psychReadiness: 64,
    quadrant: "Adaptif",
    plotX: 36,
    plotY: 56,
  },
  {
    ref: "p_adaptif_03",
    name: "Dian Susanti",
    shortName: "Dian S.",
    kelas: "XII RPL 2",
    uiUxScore: 75,
    psychReadiness: 63,
    quadrant: "Adaptif",
    plotX: 46,
    plotY: 48,
  },
  {
    ref: "p_adaptif_04",
    name: "Wahyu Jaya",
    shortName: "Wahyu J.",
    kelas: "XII RPL 1",
    uiUxScore: 73,
    psychReadiness: 62,
    quadrant: "Adaptif",
    plotX: 31,
    plotY: 32,
  },
  {
    ref: "p_adaptif_05",
    name: "Putri Handayani",
    shortName: "Putri H.",
    kelas: "XII RPL 2",
    uiUxScore: 76,
    psychReadiness: 65,
    quadrant: "Adaptif",
    plotX: 42,
    plotY: 60,
  },
  {
    ref: "p_adaptif_06",
    name: "Ilham Saputra",
    shortName: "Ilham S.",
    kelas: "XII RPL 1",
    uiUxScore: 74,
    psychReadiness: 64,
    quadrant: "Adaptif",
    plotX: 49,
    plotY: 39,
  },
  {
    ref: "p_adaptif_07",
    name: "Nadia Kusuma",
    shortName: "Nadia K.",
    kelas: "XII RPL 2",
    uiUxScore: 75,
    psychReadiness: 66,
    quadrant: "Adaptif",
    plotX: 38,
    plotY: 44,
  },
  {
    ref: "p_adaptif_08",
    name: "Taufik Hidayat",
    shortName: "Taufik H.",
    kelas: "XII RPL 1",
    uiUxScore: 73,
    psychReadiness: 63,
    quadrant: "Adaptif",
    plotX: 52,
    plotY: 51,
  },

  // Kuadran IV: Rentan (4 siswa)
  {
    ref: "p_rentan_01",
    name: "Dimas Pratama",
    shortName: "Dimas P.",
    kelas: "XII RPL 2",
    uiUxScore: 67,
    psychReadiness: 48,
    quadrant: "Rentan",
    plotX: 36,
    plotY: 62,
  },
  {
    ref: "p_rentan_02",
    name: "Reza Pahlevi",
    shortName: "Reza P.",
    kelas: "XII RPL 1",
    uiUxScore: 65,
    psychReadiness: 45,
    quadrant: "Rentan",
    plotX: 25,
    plotY: 54,
  },
  {
    ref: "p_rentan_03",
    name: "Maya Damayanti",
    shortName: "Maya D.",
    kelas: "XII RPL 2",
    uiUxScore: 66,
    psychReadiness: 44,
    quadrant: "Rentan",
    plotX: 28,
    plotY: 48,
  },
  {
    ref: "p_rentan_04",
    name: "Budi Hartono",
    shortName: "Budi H.",
    kelas: "XII RPL 1",
    uiUxScore: 63,
    psychReadiness: 39,
    quadrant: "Rentan",
    plotX: 16,
    plotY: 28,
  },
];

const DUMMY_RUBRIC_STATS: UiUxRubricStat[] = [
  {
    criterionId: "criterion_wireframing",
    order: 1,
    criterionName: "Wireframing",
    percentage: 84.5,
    qualityLabel: "Sangat Baik",
  },
  {
    criterionId: "criterion_prototyping",
    order: 2,
    criterionName: "Prototyping",
    percentage: 84.5,
    qualityLabel: "Sangat Baik",
  },
  {
    criterionId: "criterion_design_system",
    order: 3,
    criterionName: "Design System",
    percentage: 84.5,
    qualityLabel: "Sangat Baik",
  },
  {
    criterionId: "criterion_user_flow",
    order: 4,
    criterionName: "User Flow",
    percentage: 84.5,
    qualityLabel: "Sangat Baik",
  },
];

function qualityLabelFromPct(
  pct: number,
): "Sangat Baik" | "Baik" | "Cukup" | "Perlu Bimbingan" {
  if (pct >= 80) return "Sangat Baik";
  if (pct >= 70) return "Baik";
  if (pct >= 55) return "Cukup";
  return "Perlu Bimbingan";
}

function psychLabelFromScore(
  score: number,
): "Terkendali" | "Waspada" | "Rentan" {
  if (score >= 65) return "Terkendali";
  if (score >= 50) return "Waspada";
  return "Rentan";
}

function buildRecommendations(
  counts: Record<UiUxQuadrant, { count: number; pct: number }>,
): UiUxRecommendation[] {
  return [
    {
      priority: 1,
      quadrant: "Rentan",
      count: counts.Rentan.count,
      title: "Konseling Kolaboratif BK + Remedial Praktikum",
      description:
        "Pendampingan psikologis pengurangan screen-fatigue dan bedah ulang tugas Figma sederhana per tahapan.",
    },
    {
      priority: 2,
      quadrant: "Potensial",
      count: counts.Potensial.count,
      title: "Coaching Clinic Time Management & Dekomposisi Sprint",
      description:
        "Siswa mahir mendesain namun tertekan ekspektasi. Pembekalan teknik Pomodoro dan pembagian porsi kerja kelompok.",
    },
    {
      priority: 3,
      quadrant: "Adaptif",
      count: counts.Adaptif.count,
      title: "Peer Mentoring Desain + Akselerasi Figma",
      description:
        "Pasangkan dengan siswa Kuadran Unggul untuk hands-on Auto-Layout dan Design Token secara kolaboratif.",
    },
    {
      priority: 4,
      quadrant: "Unggul",
      count: counts.Unggul.count,
      title: "Penyaluran Project Portofolio Klien DUDI & BNSP",
      description:
        "Mengarahkan siswa untuk menyusun studi kasus Behance/Dribbble nyata dan pendaftaran uji sertifikasi LSP P-1.",
    },
  ];
}

function computeQuadrantCounts(
  students: UiUxStudentRow[],
): Record<UiUxQuadrant, { count: number; pct: number }> {
  const total = students.length || 1;
  const counts: Record<UiUxQuadrant, number> = {
    Unggul: 0,
    Potensial: 0,
    Adaptif: 0,
    Rentan: 0,
  };
  for (const s of students) {
    counts[s.quadrant] += 1;
  }
  return {
    Unggul: {
      count: counts.Unggul,
      pct: Math.round((counts.Unggul / total) * 1000) / 10,
    },
    Potensial: {
      count: counts.Potensial,
      pct: Math.round((counts.Potensial / total) * 1000) / 10,
    },
    Adaptif: {
      count: counts.Adaptif,
      pct: Math.round((counts.Adaptif / total) * 1000) / 10,
    },
    Rentan: {
      count: counts.Rentan,
      pct: Math.round((counts.Rentan / total) * 1000) / 10,
    },
  };
}

export function buildDummyUiUxDashboardData(
  sourceNote = "Menampilkan data dummy (endpoint /api/v1/assessments/ui-ux belum terhubung ke eventId aktif).",
): UiUxDashboardData {
  const students: UiUxStudentRow[] = DUMMY_STUDENTS_SEED.map((s) => ({
    participantRef: s.ref,
    name: s.name,
    shortName: s.shortName,
    kelas: s.kelas,
    uiUxScore: s.uiUxScore,
    psychReadiness: s.psychReadiness,
    psychLabel: psychLabelFromScore(s.psychReadiness),
    quadrant: s.quadrant,
    plotX: s.plotX,
    plotY: s.plotY,
  }));

  const avgUiUx =
    Math.round(
      (students.reduce((acc, s) => acc + s.uiUxScore, 0) / students.length) *
        10,
    ) / 10;
  const avgPsych =
    Math.round(
      (students.reduce((acc, s) => acc + s.psychReadiness, 0) /
        students.length) *
        10,
    ) / 10;
  const quadrantCounts = computeQuadrantCounts(students);

  return {
    source: "dummy",
    sourceNote,
    averageUiUxScore: avgUiUx,
    averagePsychReadiness: avgPsych,
    totalStudents: students.length,
    urgentCount: quadrantCounts.Rentan.count,
    urgentNote:
      "Terdeteksi kombinasi penguasaan Figma di bawah KKM (<70) dan indikasi kecemasan deadline tinggi.",
    quadrantCounts,
    students,
    rubricStats: DUMMY_RUBRIC_STATS,
    recommendations: buildRecommendations(quadrantCounts),
  };
}

export function buildUiUxDashboardDataFromApi(
  summaryRows: UiUxAssessmentItem[],
  rubricRows: UiUxRubricItem[],
): UiUxDashboardData {
  if (summaryRows.length === 0) {
    return buildDummyUiUxDashboardData(
      "Endpoint /api/v1/assessments/ui-ux mengembalikan 0 baris; menampilkan data dummy.",
    );
  }

  // Kelompokkan nilai per participantRef sesuai dokumentasi commit-ui-ux-api.md
  const byParticipant = new Map<
    string,
    { scores: number[]; kkm: number | null; eventName: string }
  >();
  for (const row of summaryRows) {
    const existing = byParticipant.get(row.participantRef);
    if (existing) {
      existing.scores.push(row.score);
    } else {
      byParticipant.set(row.participantRef, {
        scores: [row.score],
        kkm: row.kkm,
        eventName: row.eventName,
      });
    }
  }

  const students: UiUxStudentRow[] = Array.from(byParticipant.entries()).map(
    ([ref, info], index) => {
      const avgScore =
        Math.round(
          (info.scores.reduce((a, b) => a + b, 0) / info.scores.length) * 10,
        ) / 10;
      const kkmThreshold = info.kkm ?? 70;
      // Data kesiapan psikologis, nama, & kelas belum diekspor oleh API draft -> isi deterministik dummy
      const dummyPsych = 45 + ((index * 17 + Math.round(avgScore)) % 45);
      const isSkillHigh = avgScore >= kkmThreshold;
      const isPsychHealthy = dummyPsych >= 50;
      const quadrant: UiUxQuadrant =
        isSkillHigh && isPsychHealthy
          ? "Unggul"
          : isSkillHigh && !isPsychHealthy
            ? "Potensial"
            : !isSkillHigh && isPsychHealthy
              ? "Adaptif"
              : "Rentan";

      return {
        participantRef: ref,
        name: `Peserta ${ref.slice(0, 8)}`,
        shortName: `Peserta ${index + 1}`,
        kelas: "XII RPL 1",
        uiUxScore: avgScore,
        psychReadiness: dummyPsych,
        psychLabel: psychLabelFromScore(dummyPsych),
        quadrant,
        plotX: Math.min(88, Math.max(12, avgScore)),
        plotY: Math.min(86, Math.max(18, dummyPsych)),
      };
    },
  );

  // Hitung rata-rata kriteria rubrik dari /api/v1/assessments/ui-ux/rubric
  const criteriaMap = new Map<
    string,
    { order: number; name: string; pcts: number[] }
  >();
  for (const row of rubricRows) {
    for (const c of row.criteria) {
      const pct = c.maxScore > 0 ? (c.score / c.maxScore) * 100 : 0;
      const existing = criteriaMap.get(c.criterionId);
      if (existing) {
        existing.pcts.push(pct);
      } else {
        criteriaMap.set(c.criterionId, {
          order: c.order,
          name: c.criterionName,
          pcts: [pct],
        });
      }
    }
  }

  const rubricStats: UiUxRubricStat[] =
    criteriaMap.size > 0
      ? Array.from(criteriaMap.entries())
          .map(([criterionId, info]) => {
            const pct =
              Math.round(
                (info.pcts.reduce((a, b) => a + b, 0) / info.pcts.length) * 10,
              ) / 10;
            return {
              criterionId,
              order: info.order,
              criterionName: info.name,
              percentage: pct,
              qualityLabel: qualityLabelFromPct(pct),
            };
          })
          .sort((a, b) => a.order - b.order)
      : DUMMY_RUBRIC_STATS;

  const avgUiUx =
    Math.round(
      (students.reduce((acc, s) => acc + s.uiUxScore, 0) / students.length) *
        10,
    ) / 10;
  const avgPsych =
    Math.round(
      (students.reduce((acc, s) => acc + s.psychReadiness, 0) /
        students.length) *
        10,
    ) / 10;
  const quadrantCounts = computeQuadrantCounts(students);

  return {
    source: "api",
    sourceNote: `Data skor & rubrik dimuat dari /api/v1/assessments/ui-ux (${students.length} peserta). Kolom nama, kelas, dan kesiapan psikologis menggunakan data dummy sementara.`,
    averageUiUxScore: avgUiUx,
    averagePsychReadiness: avgPsych,
    totalStudents: students.length,
    urgentCount: quadrantCounts.Rentan.count,
    urgentNote:
      "Terdeteksi kombinasi penguasaan Figma di bawah KKM (<70) dan indikasi kecemasan deadline tinggi.",
    quadrantCounts,
    students,
    rubricStats,
    recommendations: buildRecommendations(quadrantCounts),
  };
}

export async function fetchUiUxDashboardData(options?: {
  eventId?: string;
  assignmentId?: string;
  signal?: AbortSignal;
}): Promise<UiUxDashboardData> {
  const params = new URLSearchParams();
  if (options?.eventId?.trim()) {
    params.set("eventId", options.eventId.trim());
  }
  if (options?.assignmentId?.trim()) {
    params.set("assignmentId", options.assignmentId.trim());
  }
  const qs = params.toString();
  const res = await fetch(`/api/asesmen-ui-ux${qs ? `?${qs}` : ""}`, {
    method: "GET",
    signal: options?.signal,
  });

  if (!res.ok) {
    let msg = `Layanan Asesmen UI/UX merespons status ${res.status}.`;
    try {
      const err = (await res.json()) as { detail?: string; message?: string };
      msg = err.detail || err.message || msg;
    } catch {
      // Abaikan jika bukan JSON.
    }
    throw new Error(msg);
  }

  const payload = (await res.json()) as
    | { source: "dummy"; message?: string }
    | {
        source: "api";
        summary: UiUxApiSummaryResponse;
        rubric: UiUxApiRubricResponse;
      };

  if (payload.source === "api") {
    return buildUiUxDashboardDataFromApi(
      payload.summary.data ?? [],
      payload.rubric.data ?? [],
    );
  }

  return buildDummyUiUxDashboardData(payload.message);
}
