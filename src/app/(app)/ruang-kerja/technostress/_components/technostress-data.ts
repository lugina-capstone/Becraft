export type StressCategory = "Tinggi" | "Sedang" | "Rendah";

export type NgramMode = "both" | "bigram" | "unigram";

export type TechnostressStudent = {
  id: string;
  name: string;
  post_date?: string;
  kalkulasi?: number;
  rounded_scale?: number;
  kategori?: StressCategory;
  essay_text?: string;
};

export type TopNgramItem = {
  Frasa: string;
  Frekuensi: number;
};

export type TechnostressSummary = {
  total_records: number;
  can_render_chart: boolean;
  can_render_wordcloud: boolean;
  chart_missing_params?: string[];
  wordcloud_missing_params?: string[];
  stress_counts: Partial<Record<StressCategory, number>>;
};

export type TechnostressAnalyzeResponse = {
  success: boolean;
  summary: TechnostressSummary;
  students: TechnostressStudent[];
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

export type TechnostressAnalyzeRequest = {
  data: unknown;
  ngram_mode: NgramMode;
  cloud_theme: string;
  max_words: number;
  custom_stopwords: string[];
};

export const ANALYTICS_API_URL = (
  process.env.NEXT_PUBLIC_ANALYTICS_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

/** Memecah string stopword dipisah koma menjadi array untuk dikirim ke backend Python. */
export function parseCustomStopwords(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** Mengirim payload survei ke endpoint FastAPI `/api/technostress/analyze`. */
export async function analyzeTechnostress(
  payload: TechnostressAnalyzeRequest,
  signal?: AbortSignal,
): Promise<TechnostressAnalyzeResponse> {
  const response = await fetch(
    `${ANALYTICS_API_URL}/api/technostress/analyze`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    },
  );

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

  return (await response.json()) as TechnostressAnalyzeResponse;
}
