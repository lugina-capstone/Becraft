import { describe, expect, it, vi } from "vitest";

import {
  analyzeTechnostressFile,
  fetchTechnostressSample,
  fetchTechnostressUploadDetail,
  fetchTechnostressUploads,
} from "./technostress-data";

const MOCK_ANALYZE_RESPONSE = {
  success: true,
  upload_id: 12,
  summary: {
    total_records: 1,
    can_render_chart: true,
    can_render_scatter: true,
    can_render_wordcloud: true,
    kalkulasi_mode: "auto_fallback",
    average_score: 4.3,
    scale_note:
      "Skala Likert pertanyaan: 1 = paling jelek/kurang, 5 = paling bagus.",
    stress_counts: { Tinggi: 1 },
  },
  students: [
    {
      id: "RES-001",
      name: "Aditya Pratama",
      kalkulasi: 4.3,
      rounded_scale: 4,
      kategori: "Tinggi",
    },
  ],
  question_analysis: {
    questions: [
      {
        question_index: 1,
        question: "Koneksi internet saat belajar",
        average_score: 2.0,
        min_score: 2.0,
        max_score: 2.0,
        total_responses: 1,
        distribution: { "1": 0, "2": 1, "3": 0, "4": 0, "5": 0 },
      },
    ],
    lowest_questions: [],
    scatter_aggregated: [
      {
        question_index: 1,
        question: "Koneksi internet saat belajar",
        likert_value: 2,
        count: 1,
        percentage: 100,
        students: ["Aditya Pratama"],
      },
    ],
  },
  top_ngrams: {
    high: [{ Frasa: "error", Frekuensi: 1 }],
    medium: [],
    low: [],
  },
  wordclouds: {
    Tinggi: "data:image/png;base64,AAA",
    Sedang: null,
    Rendah: null,
    Semua: "data:image/png;base64,BBB",
  },
};

describe("technostress-data BFF client", () => {
  it("mengirim FormData ke /api/technostress/analyze", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_ANALYZE_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const file = new File(["name,kalkulasi\nAditya,4.3"], "survey.csv", {
      type: "text/csv",
    });

    const result = await analyzeTechnostressFile({
      file,
      ngram_mode: "both",
      cloud_theme: "white",
      max_words: 60,
      custom_stopwords: "sekolah, aplikasi",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/technostress/analyze",
      expect.objectContaining({
        method: "POST",
        body: expect.any(FormData),
      }),
    );
    expect(result.upload_id).toBe(12);
    expect(result.summary.average_score).toBe(4.3);

    fetchSpy.mockRestore();
  });

  it("mengambil data contoh dari /api/technostress/sample", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_ANALYZE_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await fetchTechnostressSample();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/technostress/sample",
      expect.objectContaining({ method: "GET" }),
    );
    expect(result.question_analysis?.scatter_aggregated).toHaveLength(1);

    fetchSpy.mockRestore();
  });

  it("mengambil riwayat upload dan detail upload dari BFF", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, total: 1, uploads: [{ id: 12 }] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(MOCK_ANALYZE_RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const list = await fetchTechnostressUploads();
    expect(list.total).toBe(1);

    const detail = await fetchTechnostressUploadDetail(12, {
      ngram_mode: "bigram",
      max_words: 40,
    });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      "/api/technostress/uploads/12?ngram_mode=bigram&cloud_theme=white&max_words=40",
      expect.objectContaining({ method: "GET" }),
    );
    expect(detail.summary.total_records).toBe(1);

    fetchSpy.mockRestore();
  });
});
