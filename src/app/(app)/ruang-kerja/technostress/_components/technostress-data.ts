export type StressCategory = "Tinggi" | "Sedang" | "Rendah";

export type NgramMode = "both" | "bigram" | "unigram";

export type TechnostressStudent = {
  id: string;
  name: string;
  post_date?: string;
  kalkulasi?: number | null;
  kalkulasi_source?: string;
  rounded_scale?: number | null;
  kategori?: StressCategory;
  avg_likert?: number | null;
  likert_answers?: Record<string, number>;
  essay_text?: string;
};

export type TopNgramItem = {
  Frasa: string;
  Frekuensi: number;
};

export type QuestionStat = {
  question_index: number;
  column?: string;
  question: string;
  average_score: number | null;
  min_score: number | null;
  max_score: number | null;
  total_responses: number;
  distribution: Record<string, number>;
};

export type ScatterAggregatedPoint = {
  question_index: number;
  question: string;
  likert_value: number;
  count: number;
  percentage: number;
  students: string[];
};

export type QuestionAnalysis = {
  questions: QuestionStat[];
  lowest_questions: QuestionStat[];
  scatter_aggregated: ScatterAggregatedPoint[];
};

export type TechnostressSummary = {
  total_records: number;
  can_render_chart: boolean;
  can_render_scatter?: boolean;
  can_render_wordcloud: boolean;
  kalkulasi_mode?: string;
  likert_questions_found?: string[];
  essay_columns_found?: string[];
  stress_counts: Partial<Record<StressCategory, number>>;
  average_score?: number | null;
  scale_note?: string;
};

export type TechnostressAnalyzeResponse = {
  success: boolean;
  upload_id?: number;
  filename?: string;
  created_at?: string;
  summary: TechnostressSummary;
  students: TechnostressStudent[];
  question_analysis?: QuestionAnalysis;
  top_ngrams: {
    high: TopNgramItem[];
    medium?: TopNgramItem[];
    sedang?: TopNgramItem[];
    low: TopNgramItem[];
  };
  wordclouds: {
    Tinggi?: string | null;
    Sedang?: string | null;
    Rendah?: string | null;
    Semua?: string | null;
  };
};

export type TechnostressUploadItem = {
  id: number;
  filename: string;
  total_records: number;
  summary: TechnostressSummary;
  uploaded_by: {
    id: number | string;
    name: string;
    role: string;
  } | null;
  created_at: string;
};

export type TechnostressUploadsListResponse = {
  success: boolean;
  total: number;
  uploads: TechnostressUploadItem[];
};

export type TechnostressAnalyzeFormParams = {
  file: File;
  ngram_mode: NgramMode;
  cloud_theme?: string;
  max_words: number;
  custom_stopwords: string;
};

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Layanan analitik merespons dengan status ${response.status}.`;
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

/** Mengunggah file survei (.csv/.xlsx/.xls) via FormData ke BFF `/api/technostress/analyze`. */
export async function analyzeTechnostressFile(
  params: TechnostressAnalyzeFormParams,
  signal?: AbortSignal,
): Promise<TechnostressAnalyzeResponse> {
  const formData = new FormData();
  formData.append("file", params.file);
  formData.append("ngram_mode", params.ngram_mode);
  formData.append("cloud_theme", params.cloud_theme ?? "white");
  formData.append("max_words", String(params.max_words));
  formData.append("custom_stopwords", params.custom_stopwords);

  const response = await fetch("/api/technostress/analyze", {
    method: "POST",
    body: formData,
    signal,
  });

  return parseJsonOrThrow<TechnostressAnalyzeResponse>(response);
}

/** Mengambil hasil analisis data contoh dari BFF `/api/technostress/sample`. */
export async function fetchTechnostressSample(
  signal?: AbortSignal,
): Promise<TechnostressAnalyzeResponse> {
  const response = await fetch("/api/technostress/sample", {
    method: "GET",
    signal,
  });
  return parseJsonOrThrow<TechnostressAnalyzeResponse>(response);
}

/** Mengambil daftar riwayat upload Technostress dari BFF `/api/technostress/uploads`. */
export async function fetchTechnostressUploads(
  signal?: AbortSignal,
): Promise<TechnostressUploadsListResponse> {
  const response = await fetch("/api/technostress/uploads", {
    method: "GET",
    signal,
  });
  return parseJsonOrThrow<TechnostressUploadsListResponse>(response);
}

/** Mengambil detail hasil upload tersimpan dari BFF `/api/technostress/uploads/[id]`. */
export async function fetchTechnostressUploadDetail(
  uploadId: number,
  options: {
    ngram_mode: NgramMode;
    cloud_theme?: string;
    max_words: number;
  },
  signal?: AbortSignal,
): Promise<TechnostressAnalyzeResponse> {
  const query = new URLSearchParams({
    ngram_mode: options.ngram_mode,
    cloud_theme: options.cloud_theme ?? "white",
    max_words: String(options.max_words),
  });

  const response = await fetch(
    `/api/technostress/uploads/${uploadId}?${query.toString()}`,
    {
      method: "GET",
      signal,
    },
  );
  return parseJsonOrThrow<TechnostressAnalyzeResponse>(response);
}

/** Menghapus riwayat upload Technostress tersimpan melalui BFF `/api/technostress/uploads/[id]`. */
export async function deleteTechnostressUpload(
  uploadId: number,
): Promise<{ success: boolean; deleted_upload_id: number }> {
  const response = await fetch(`/api/technostress/uploads/${uploadId}`, {
    method: "DELETE",
  });
  return parseJsonOrThrow<{ success: boolean; deleted_upload_id: number }>(
    response,
  );
}
