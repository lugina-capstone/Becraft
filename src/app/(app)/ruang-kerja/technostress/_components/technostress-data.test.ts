import { describe, expect, it, vi } from "vitest";

import {
  ANALYTICS_API_URL,
  analyzeTechnostress,
  parseCustomStopwords,
} from "./technostress-data";

describe("technostress-data API client", () => {
  it("memecah string stopwords tambahan menjadi array bersih", () => {
    expect(parseCustomStopwords(" Aplikasi, sistem , , belajar ")).toEqual([
      "aplikasi",
      "sistem",
      "belajar",
    ]);
    expect(parseCustomStopwords("")).toEqual([]);
  });

  it("mengirim POST ke /api/technostress/analyze dan mengembalikan hasil analisis", async () => {
    const mockResponse = {
      success: true,
      summary: {
        total_records: 1,
        can_render_chart: true,
        can_render_wordcloud: true,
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
      top_ngrams: {
        high: [{ Frasa: "error", Frekuensi: 1 }],
        low: [],
      },
      wordclouds: {
        Tinggi: "data:image/png;base64,AAA",
        Sedang: null,
        Rendah: null,
        Semua: "data:image/png;base64,BBB",
      },
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(mockResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await analyzeTechnostress({
      data: [{ id: "RES-001", name: "Aditya Pratama" }],
      ngram_mode: "both",
      cloud_theme: "white",
      max_words: 60,
      custom_stopwords: ["sekolah"],
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      `${ANALYTICS_API_URL}/api/technostress/analyze`,
      expect.objectContaining({
        method: "POST",
      }),
    );
    expect(result.summary.total_records).toBe(1);
    expect(result.wordclouds.Tinggi).toBe("data:image/png;base64,AAA");

    fetchSpy.mockRestore();
  });
});
