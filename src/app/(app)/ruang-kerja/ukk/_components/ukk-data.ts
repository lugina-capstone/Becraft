export type UkkCategory =
  "Sangat Kompeten" | "Kompeten" | "Cukup Kompeten" | "Belum Kompeten";

export const UKK_CATEGORIES: readonly UkkCategory[] = [
  "Sangat Kompeten",
  "Kompeten",
  "Cukup Kompeten",
  "Belum Kompeten",
];

export const UKK_CATEGORY_BAR_CLASS: Record<UkkCategory, string> = {
  "Sangat Kompeten": "bg-success-600",
  Kompeten: "bg-primary-500",
  "Cukup Kompeten": "bg-warning-500",
  "Belum Kompeten": "bg-danger-500",
};

export const UKK_CATEGORY_BADGE_TONE: Record<
  UkkCategory,
  "success" | "primary" | "warning" | "danger"
> = {
  "Sangat Kompeten": "success",
  Kompeten: "primary",
  "Cukup Kompeten": "warning",
  "Belum Kompeten": "danger",
};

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

export type UkkUploaderInfo = {
  id: number | string;
  name: string;
  role: string;
};

export type UkkAnalyzeResponse = {
  success: boolean;
  upload_id?: number;
  filename?: string;
  source?: string;
  source_type?: string;
  created_at?: string;
  uploaded_by?: UkkUploaderInfo | null;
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

export type UkkUploadItem = {
  id: number;
  filename: string;
  source_type: string;
  total_records: number;
  years: number[];
  summary_by_year: UkkYearSummary[];
  uploaded_by: UkkUploaderInfo | null;
  created_at: string;
};

export type UkkUploadsListResponse = {
  success: boolean;
  total: number;
  uploads: UkkUploadItem[];
};

export type UkkDeleteUploadResponse = {
  success: boolean;
  deleted_upload_id: number;
};

async function parseApiResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message =
      response.status === 401
        ? "Sesi login Anda belum aktif atau sudah berakhir (401). Silakan login ulang."
        : response.status === 403
          ? "Anda tidak memiliki izin untuk mengakses atau mengelola data UKK ini (403)."
          : `Layanan analitik UKK merespons dengan status ${response.status}.`;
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

/** Mengambil dataset contoh UKK dari BFF `GET /api/ukk/sample`. */
export async function fetchUkkSample(
  signal?: AbortSignal,
): Promise<UkkAnalyzeResponse> {
  const response = await fetch("/api/ukk/sample", {
    method: "GET",
    signal,
  });
  return parseApiResponse<UkkAnalyzeResponse>(response);
}

/** Mengirim payload JSON nilai UKK ke BFF `POST /api/ukk/analyze`. */
export async function analyzeUkkJson(
  payload: UkkAnalyzeRequest,
  signal?: AbortSignal,
): Promise<UkkAnalyzeResponse> {
  const response = await fetch("/api/ukk/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  return parseApiResponse<UkkAnalyzeResponse>(response);
}

/** Mengunggah satu atau beberapa file CSV/Excel ke BFF `POST /api/ukk/analyze/upload`. */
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

  const response = await fetch("/api/ukk/analyze/upload", {
    method: "POST",
    body: formData,
    signal: options?.signal,
  });
  return parseApiResponse<UkkAnalyzeResponse>(response);
}

/** Mengambil daftar riwayat upload UKK dari BFF `GET /api/ukk/uploads`. */
export async function fetchUkkUploads(
  signal?: AbortSignal,
): Promise<UkkUploadsListResponse> {
  const response = await fetch("/api/ukk/uploads", {
    method: "GET",
    signal,
  });
  return parseApiResponse<UkkUploadsListResponse>(response);
}

/** Mengambil detail hasil upload UKK tersimpan dari BFF `GET /api/ukk/uploads/[id]`. */
export async function fetchUkkUploadDetail(
  uploadId: number,
  signal?: AbortSignal,
): Promise<UkkAnalyzeResponse> {
  const response = await fetch(`/api/ukk/uploads/${uploadId}`, {
    method: "GET",
    signal,
  });
  return parseApiResponse<UkkAnalyzeResponse>(response);
}

/** Menghapus riwayat upload UKK dari BFF `DELETE /api/ukk/uploads/[id]`. */
export async function deleteUkkUpload(
  uploadId: number,
): Promise<UkkDeleteUploadResponse> {
  const response = await fetch(`/api/ukk/uploads/${uploadId}`, {
    method: "DELETE",
  });
  return parseApiResponse<UkkDeleteUploadResponse>(response);
}
