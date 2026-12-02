export type StressCategory = "Tinggi" | "Sedang" | "Rendah";

export type NgramMode = "both" | "bigram" | "unigram";

export type TechnostressRecord = {
  id: string;
  name: string;
  post_date: string;
  kalkulasi?: number;
  rounded_scale?: number;
  kategori?: StressCategory;
  essay_text?: string;
};

export type WordFrequency = {
  phrase: string;
  count: number;
};

export type ParsedPayloadResult =
  | {
      success: false;
      errorMessage: string;
    }
  | {
      success: true;
      records: TechnostressRecord[];
      canRenderChart: boolean;
      canRenderWordcloud: boolean;
      chartMissingParams: string[];
      wordcloudMissingParams: string[];
    };

const BASE_STOPWORDS = new Set([
  "yang",
  "dan",
  "di",
  "ke",
  "dari",
  "untuk",
  "pada",
  "dengan",
  "karena",
  "saat",
  "ketika",
  "saya",
  "aku",
  "kami",
  "kita",
  "ini",
  "itu",
  "juga",
  "atau",
  "tetapi",
  "tapi",
  "namun",
  "lebih",
  "sangat",
  "cukup",
  "sering",
  "kadang",
  "dalam",
  "tidak",
  "kurang",
  "bisa",
  "dapat",
  "agar",
  "supaya",
  "sehingga",
  "oleh",
  "sebagai",
  "sudah",
  "belum",
  "masih",
  "akan",
  "ada",
  "jadi",
  "membuat",
  "merasa",
  "hal",
  "tersebut",
]);

function deriveCategory(score: number): StressCategory {
  if (score >= 3.5) return "Tinggi";
  if (score >= 2.5) return "Sedang";
  return "Rendah";
}

function normalizeCategory(
  raw: unknown,
  score?: number,
): StressCategory | undefined {
  if (typeof raw === "string") {
    const lower = raw.trim().toLowerCase();
    if (lower.includes("tinggi")) return "Tinggi";
    if (lower.includes("sedang")) return "Sedang";
    if (lower.includes("rendah")) return "Rendah";
  }
  if (typeof score === "number" && Number.isFinite(score)) {
    return deriveCategory(score);
  }
  return undefined;
}

/** Mengubah payload JSON mentah menjadi daftar responden tervalidasi untuk tampilan frontend. */
export function parseTechnostressPayload(raw: unknown): ParsedPayloadResult {
  const rows = Array.isArray(raw)
    ? raw
    : typeof raw === "object" &&
        raw !== null &&
        "data" in raw &&
        Array.isArray((raw as { data: unknown }).data)
      ? (raw as { data: unknown[] }).data
      : null;

  if (!rows) {
    return {
      success: false,
      errorMessage:
        "Payload JSON harus berupa array data atau objek dengan properti `data`.",
    };
  }

  if (rows.length === 0) {
    return {
      success: true,
      records: [],
      canRenderChart: false,
      canRenderWordcloud: false,
      chartMissingParams: [],
      wordcloudMissingParams: [],
    };
  }

  const first = rows[0];
  if (typeof first !== "object" || first === null) {
    return {
      success: false,
      errorMessage: "Setiap elemen data responden harus berupa objek JSON.",
    };
  }

  const sampleKeys = new Set<string>();
  for (const item of rows) {
    if (typeof item === "object" && item !== null) {
      for (const key of Object.keys(item)) {
        sampleKeys.add(key);
      }
    }
  }

  const requiredChartKeys = [
    "id",
    "name",
    "post_date",
    "kalkulasi",
    "kategori",
  ];
  const chartMissingParams = requiredChartKeys.filter(
    (key) => !sampleKeys.has(key),
  );

  const hasEssayFields = Array.from(sampleKeys).some(
    (key) => key === "essay_text" || key.startsWith("essay_"),
  );
  const wordcloudMissingParams = hasEssayFields ? [] : ["essay_1 / essay_text"];

  const records: TechnostressRecord[] = rows.map((item, index) => {
    const obj = (
      typeof item === "object" && item !== null ? item : {}
    ) as Record<string, unknown>;

    const rawScore =
      typeof obj.kalkulasi === "number"
        ? obj.kalkulasi
        : typeof obj.kalkulasi === "string"
          ? Number.parseFloat(obj.kalkulasi)
          : undefined;
    const score =
      rawScore !== undefined && Number.isFinite(rawScore)
        ? rawScore
        : undefined;

    const essayParts = Object.entries(obj)
      .filter(
        ([key, val]) =>
          (key === "essay_text" || key.startsWith("essay_")) &&
          typeof val === "string" &&
          val.trim().length > 0,
      )
      .map(([, val]) => (val as string).trim());

    const rounded =
      typeof obj.rounded_scale === "number"
        ? obj.rounded_scale
        : score !== undefined
          ? Math.min(5, Math.max(1, Math.round(score)))
          : undefined;

    return {
      id: typeof obj.id === "string" && obj.id ? obj.id : `SIS-${index + 1}`,
      name:
        typeof obj.name === "string" && obj.name
          ? obj.name
          : `Siswa ${index + 1}`,
      post_date:
        typeof obj.post_date === "string" && obj.post_date
          ? obj.post_date
          : "-",
      kalkulasi: score,
      rounded_scale: rounded,
      kategori: normalizeCategory(obj.kategori, score),
      essay_text: essayParts.length > 0 ? essayParts.join(" ") : undefined,
    };
  });

  return {
    success: true,
    records,
    canRenderChart: chartMissingParams.length === 0,
    canRenderWordcloud: wordcloudMissingParams.length === 0,
    chartMissingParams,
    wordcloudMissingParams,
  };
}

/** Mengekstrak frekuensi unigram/bigram untuk visualisasi word cloud & top frasa. */
export function extractFrequencies(
  records: TechnostressRecord[],
  category: StressCategory,
  ngramMode: NgramMode,
  customStopwordsRaw: string,
  maxWords: number,
): WordFrequency[] {
  const customStopwords = new Set(
    customStopwordsRaw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );

  const counts = new Map<string, number>();

  for (const record of records) {
    if (record.kategori !== category || !record.essay_text) continue;

    const tokens = record.essay_text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter(
        (token) =>
          token.length >= 3 &&
          !BASE_STOPWORDS.has(token) &&
          !customStopwords.has(token),
      );

    if (ngramMode === "unigram" || ngramMode === "both") {
      for (const token of tokens) {
        counts.set(token, (counts.get(token) ?? 0) + 1);
      }
    }

    if (ngramMode === "bigram" || ngramMode === "both") {
      for (let i = 0; i < tokens.length - 1; i++) {
        const bigram = `${tokens[i]} ${tokens[i + 1]}`;
        counts.set(bigram, (counts.get(bigram) ?? 0) + 1);
      }
    }
  }

  return Array.from(counts.entries())
    .map(([phrase, count]) => ({ phrase, count }))
    .sort((a, b) => b.count - a.count || a.phrase.localeCompare(b.phrase))
    .slice(0, maxWords);
}
