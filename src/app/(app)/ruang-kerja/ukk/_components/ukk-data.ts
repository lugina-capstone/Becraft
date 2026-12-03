export type UkkCategory =
  "Sangat Kompeten" | "Kompeten" | "Cukup Kompeten" | "Belum Kompeten";

export const UKK_CATEGORIES: readonly UkkCategory[] = [
  "Sangat Kompeten",
  "Kompeten",
  "Cukup Kompeten",
  "Belum Kompeten",
];

export type UkkYearSummary = {
  tahun: number;
  jumlah: number;
  rata2: number;
  median: number;
  minimum: number;
  maksimum: number;
  pct_kompeten: number;
  pct_belum: number;
  delta_rata2: number | null;
};

export type UkkCategoryProportion = {
  tahun: number;
  kesimpulan: UkkCategory;
  n: number;
  persen: number;
  warna: string;
};

export type UkkDistributionStat = {
  tahun: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
};

export type UkkPaketSummary = {
  paket: string;
  tahun: number;
  rata2: number;
  jumlah: number;
};

export type UkkPaketComposition = {
  tahun: number;
  paket: string;
  kesimpulan: UkkCategory;
  n: number;
  persen: number;
};

export type UkkStudentRecord = {
  tahun: number;
  nama: string | null;
  nilai: number;
  paket: string | null;
  sumber: string | null;
  kesimpulan: UkkCategory;
};

export type UkkAnalyzeResponse = {
  success: boolean;
  source?: string;
  files_processed?: string[];
  data?: Record<string, unknown>[];
  total_records: number;
  years: number[];
  rubrik_colors: Record<string, string>;
  summary_by_year: UkkYearSummary[];
  category_proportions: UkkCategoryProportion[];
  distribution_stats: UkkDistributionStat[];
  paket_analysis: {
    summary: UkkPaketSummary[];
    composition: UkkPaketComposition[];
  };
  students: UkkStudentRecord[];
};

export type UkkAnalyzeRequest = {
  data: Record<string, unknown>[];
  tahun_manual?: number;
  tahun_filter?: number[];
  source_name?: string;
};

export const ANALYTICS_API_URL = (
  process.env.NEXT_PUBLIC_ANALYTICS_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

async function parseApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Layanan analitik UKK merespons dengan status ${response.status}.`;
    try {
      const errBody = (await response.json()) as { detail?: unknown };
      if (typeof errBody.detail === "string" && errBody.detail.trim()) {
        message = errBody.detail;
      }
    } catch {
      // Abaikan jika body error bukan JSON.
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

/** Mengirim payload JSON nilai UKK ke `POST /api/ukk/analyze`. */
export async function analyzeUkkJson(
  payload: UkkAnalyzeRequest,
  signal?: AbortSignal,
): Promise<UkkAnalyzeResponse> {
  const response = await fetch(`${ANALYTICS_API_URL}/api/ukk/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  return parseApiResponse<UkkAnalyzeResponse>(response);
}

/** Mengunggah satu atau beberapa file CSV/Excel ke `POST /api/ukk/analyze/upload`. */
export async function uploadUkkFiles(
  files: File[],
  options?: {
    headerRow?: number;
    tahunManual?: number;
    tahunFilter?: number[];
    signal?: AbortSignal;
  },
): Promise<UkkAnalyzeResponse> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  if (options?.headerRow !== undefined) {
    formData.append("header_row", String(options.headerRow));
  }
  if (options?.tahunManual !== undefined) {
    formData.append("tahun_manual", String(options.tahunManual));
  }
  if (options?.tahunFilter && options.tahunFilter.length > 0) {
    formData.append("tahun_filter", options.tahunFilter.join(","));
  }

  const response = await fetch(`${ANALYTICS_API_URL}/api/ukk/analyze/upload`, {
    method: "POST",
    body: formData,
    signal: options?.signal,
  });
  return parseApiResponse<UkkAnalyzeResponse>(response);
}
