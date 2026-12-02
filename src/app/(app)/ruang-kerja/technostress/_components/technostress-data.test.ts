import { describe, expect, it } from "vitest";

import {
  extractFrequencies,
  parseTechnostressPayload,
} from "./technostress-data";

const SAMPLE_API_RESPONSE = {
  status: "success",
  status_code: 200,
  total_records: 3,
  data: [
    {
      id: "RES-001",
      name: "Aditya Pratama",
      post_date: "2026-10-22 08:30:00",
      kalkulasi: 4.3,
      kategori: "Stress tinggi",
      essay_1: "Sistem sering error dan tugas menumpuk membuat lelah",
      essay_2: "Notifikasi tugas masuk terus di malam hari",
    },
    {
      id: "RES-002",
      name: "Hadi Wijaya",
      post_date: "2026-10-22 09:05:00",
      kalkulasi: 2.8,
      kategori: "Stress sedang",
      essay_1: "Server sekolah kadang lambat saat pagi hari",
      essay_2: "Pengalaman belajar cukup lumayan",
    },
    {
      id: "RES-003",
      name: "Budi Santoso",
      post_date: "2026-10-22 08:35:00",
      kalkulasi: 1.3,
      kategori: "Stress rendah",
      essay_1: "Aplikasi pembelajaran berjalan lancar dan mudah digunakan",
      essay_2: "Materi digital sangat membantu belajar mandiri",
    },
  ],
};

describe("technostress-data", () => {
  it("memvalidasi dan mem-parsing responden dari payload REST API", () => {
    const result = parseTechnostressPayload(SAMPLE_API_RESPONSE);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.records).toHaveLength(3);
    expect(result.canRenderChart).toBe(true);
    expect(result.canRenderWordcloud).toBe(true);
    expect(result.chartMissingParams).toEqual([]);
    expect(result.wordcloudMissingParams).toEqual([]);

    expect(result.records.map((r) => r.kategori)).toEqual([
      "Tinggi",
      "Sedang",
      "Rendah",
    ]);
  });

  it("mengekstrak frekuensi kata/frasa untuk kelompok stres tinggi dan rendah", () => {
    const result = parseTechnostressPayload(SAMPLE_API_RESPONSE);
    expect(result.success).toBe(true);
    if (!result.success) return;

    const highFreqs = extractFrequencies(
      result.records,
      "Tinggi",
      "both",
      "",
      10,
    );
    const lowFreqs = extractFrequencies(
      result.records,
      "Rendah",
      "both",
      "",
      10,
    );

    expect(highFreqs.map((item) => item.phrase)).toContain("tugas");
    expect(lowFreqs.map((item) => item.phrase)).toContain("aplikasi");
  });
});
