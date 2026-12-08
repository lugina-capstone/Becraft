import { describe, expect, it, vi } from "vitest";

import {
  analyzeUkkJson,
  deleteUkkUpload,
  fetchUkkSample,
  fetchUkkUploadDetail,
  fetchUkkUploads,
  uploadUkkFiles,
  type UkkAnalyzeResponse,
} from "./ukk-data";

const MOCK_RESPONSE: UkkAnalyzeResponse = {
  success: true,
  upload_id: 12,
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

describe("ukk-data BFF client", () => {
  it("memanggil GET /api/ukk/sample", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_RESPONSE), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await fetchUkkSample();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/ukk/sample",
      expect.objectContaining({ method: "GET" }),
    );
    expect(res.total_records).toBe(2);
    fetchSpy.mockRestore();
  });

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
      "/api/ukk/analyze",
      expect.objectContaining({ method: "POST" }),
    );
    expect(res.summary_by_year).toHaveLength(2);
    expect(res.upload_id).toBe(12);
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
      "/api/ukk/analyze/upload",
      expect.objectContaining({ method: "POST" }),
    );
    expect(res.years).toEqual([2024, 2026]);
    fetchSpy.mockRestore();
  });

  it("memanggil GET /api/ukk/uploads, GET /api/ukk/uploads/[id], dan DELETE /api/ukk/uploads/[id]", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, total: 1, uploads: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(MOCK_RESPONSE), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, deleted_upload_id: 12 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    await fetchUkkUploads();
    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      "/api/ukk/uploads",
      expect.objectContaining({ method: "GET" }),
    );

    await fetchUkkUploadDetail(12);
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      "/api/ukk/uploads/12",
      expect.objectContaining({ method: "GET" }),
    );

    const del = await deleteUkkUpload(12);
    expect(fetchSpy).toHaveBeenNthCalledWith(
      3,
      "/api/ukk/uploads/12",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(del.deleted_upload_id).toBe(12);
    fetchSpy.mockRestore();
  });

  it("menampilkan pesan jelas saat server mengembalikan 401/403", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: "Akses ditolak." }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(fetchUkkUploads()).rejects.toThrow("Akses ditolak.");
    fetchSpy.mockRestore();
  });
});
