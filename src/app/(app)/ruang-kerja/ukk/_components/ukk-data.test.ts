import { describe, expect, it, vi } from "vitest";

import {
  ANALYTICS_API_URL,
  analyzeUkkJson,
  uploadUkkFiles,
  type UkkAnalyzeResponse,
} from "./ukk-data";

const MOCK_RESPONSE: UkkAnalyzeResponse = {
  success: true,
  source: "ukk_2024.csv",
  total_records: 2,
  years: [2024, 2026],
  rubrik_colors: {
    "Belum Kompeten": "#d62728",
    "Cukup Kompeten": "#ff9f1c",
    Kompeten: "#2ca02c",
    "Sangat Kompeten": "#1f77b4",
  },
  summary_by_year: [
    {
      tahun: 2024,
      jumlah: 1,
      rata2: 78.5,
      median: 78.5,
      minimum: 78.5,
      maksimum: 78.5,
      pct_kompeten: 100,
      pct_belum: 0,
      delta_rata2: null,
    },
    {
      tahun: 2026,
      jumlah: 1,
      rata2: 92,
      median: 92,
      minimum: 92,
      maksimum: 92,
      pct_kompeten: 100,
      pct_belum: 0,
      delta_rata2: 13.5,
    },
  ],
  category_proportions: [
    {
      tahun: 2024,
      kesimpulan: "Kompeten",
      n: 1,
      persen: 100,
      warna: "#2ca02c",
    },
    {
      tahun: 2026,
      kesimpulan: "Sangat Kompeten",
      n: 1,
      persen: 100,
      warna: "#1f77b4",
    },
  ],
  distribution_stats: [
    { tahun: 2024, min: 78.5, q1: 78.5, median: 78.5, q3: 78.5, max: 78.5 },
    { tahun: 2026, min: 92, q1: 92, median: 92, q3: 92, max: 92 },
  ],
  paket_analysis: {
    summary: [{ paket: "Paket 1", tahun: 2024, rata2: 78.5, jumlah: 1 }],
    composition: [
      {
        tahun: 2024,
        paket: "Paket 1",
        kesimpulan: "Kompeten",
        n: 1,
        persen: 100,
      },
    ],
  },
  students: [
    {
      tahun: 2024,
      nama: "Ahmad Fauzan",
      nilai: 78.5,
      paket: "Paket 1",
      sumber: "ukk_2024.csv",
      kesimpulan: "Kompeten",
    },
  ],
};

describe("ukk-data API client", () => {
  it("memanggil POST /api/ukk/analyze dengan payload JSON", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await analyzeUkkJson({
      data: [{ nama: "Ahmad Fauzan", tahun: 2024, nilai: 78.5 }],
      source_name: "test_json",
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      `${ANALYTICS_API_URL}/api/ukk/analyze`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(res.summary_by_year).toHaveLength(2);
    fetchSpy.mockRestore();
  });

  it("memanggil POST /api/ukk/analyze/upload dengan FormData", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const file = new File(["nama,nilai\nBudi,85"], "ukk_2026.csv", {
      type: "text/csv",
    });
    const res = await uploadUkkFiles([file], {
      headerRow: -1,
      tahunManual: 2026,
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      `${ANALYTICS_API_URL}/api/ukk/analyze/upload`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(res.years).toEqual([2024, 2026]);
    fetchSpy.mockRestore();
  });
});
