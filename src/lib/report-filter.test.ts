import { inflateRawSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { renderReportPdf, renderReportXlsx } from "@/lib/report-export";
import {
  applyReportFilters,
  parseReportFilters,
  reportFilterQuery,
  summarizeReportFilters,
  type ReportFilterParams,
  type ReportMilestoneLike,
  type ReportRowLike,
} from "@/lib/report-filter";

const milestones: ReportMilestoneLike[] = [
  { id: "m-1", order: 1, title: "Riset Pengguna" },
  { id: "m-2", order: 2, title: "Poster Final" },
];

const sampleRows: ReportRowLike[] = [
  {
    userId: "u-1",
    name: "Aisyah Putri",
    email: "aisyah@example.com",
    team: "Tim A",
    certificate: "BC-2026-001",
    submitted: 2,
    graded: 2,
    surveysDone: 2,
    final: 90,
    kkmStatus: "lulus",
    cells: [
      {
        milestone: milestones[0]!,
        latest: {
          status: "GRADED",
          grade: {
            score: 85,
            totalScore: 17,
            maxScore: 20,
            grader: { name: "Rina Kusuma" },
          },
        },
        hasSurvey: true,
        response: { submittedAt: new Date("2026-11-20T08:00:00Z") },
        instrument: 4.5,
      },
      {
        milestone: milestones[1]!,
        latest: {
          status: "GRADED",
          grade: { score: 95, totalScore: 19, maxScore: 20 },
        },
        hasSurvey: true,
        response: { submittedAt: new Date("2026-11-25T08:00:00Z") },
        instrument: 5,
      },
    ],
  },
  {
    userId: "u-2",
    name: "=Budi Santoso",
    email: "budi@example.com",
    team: null,
    certificate: null,
    submitted: 1,
    graded: 1,
    surveysDone: 0,
    final: null,
    kkmStatus: "belum",
    cells: [
      {
        milestone: milestones[0]!,
        latest: {
          status: "GRADED",
          grade: { score: 70, totalScore: 14, maxScore: 20 },
        },
        hasSurvey: true,
        response: null,
        instrument: null,
      },
      {
        milestone: milestones[1]!,
        latest: null,
        hasSurvey: true,
        response: null,
        instrument: null,
      },
    ],
  },
];

const emptyFilters: ReportFilterParams = {
  peserta: "",
  milestone: "",
  pengerjaan: "semua",
  penilaian: "semua",
  survei: "semua",
};

describe("report-filter", () => {
  it("menghitung ringkasan KPI dan rata-rata milestone tanpa filter", () => {
    const res = applyReportFilters(milestones, sampleRows, emptyFilters);
    expect(res.visibleMilestones).toHaveLength(2);
    expect(res.filteredRows).toHaveLength(2);
    expect(res.summary.participantCount).toBe(2);
    expect(res.summary.completedTasks).toBe(2); // hanya Aisyah (2/2), Budi belum isi survei M1
    expect(res.summary.totalTasks).toBe(4);
    expect(res.summary.avgProgressPct).toBe(50);
    expect(res.summary.avgFinalScore).toBe(90);
    expect(res.summary.milestoneAverages[0]?.avgScore).toBe(77.5);
    expect(res.summary.milestoneAverages[1]?.avgScore).toBe(95);
  });

  it("menyaring peserta berdasarkan status survei dan milestone", () => {
    const filters = parseReportFilters({
      milestone: "m-1",
      survei: "belum",
    });
    const res = applyReportFilters(milestones, sampleRows, filters);
    expect(res.visibleMilestones).toHaveLength(1);
    expect(res.filteredRows.map((r) => r.row.userId)).toEqual(["u-2"]);

    const summary = summarizeReportFilters(filters, sampleRows, milestones);
    expect(summary.activeCount).toBe(2);
    expect(summary.summaryText).toContain("Milestone 1");
    expect(summary.summaryText).toContain("Survei belum diisi");
  });

  it("membentuk query string tanpa menyertakan nilai bawaan", () => {
    const qs = reportFilterQuery("ev-1", {
      ...emptyFilters,
      penilaian: "sudah",
    });
    expect(qs).toBe("acara=ev-1&penilaian=sudah");
  });
});

describe("report-export", () => {
  it("menghasilkan berkas Excel (.xlsx) valid dengan 2 worksheet", () => {
    const { visibleMilestones, filteredRows, summary } = applyReportFilters(
      milestones,
      sampleRows,
      emptyFilters,
    );
    const bytes = renderReportXlsx({
      eventTitle: "Desain Kantin Sekolah",
      organizationName: "SMK Nusantara",
      startsAt: new Date("2026-11-01T00:00:00Z"),
      endsAt: new Date("2026-11-30T00:00:00Z"),
      kkm: 75,
      generatedAt: new Date("2026-11-29T08:00:00Z"),
      filterSummary: "Semua peserta | Semua milestone",
      milestones: visibleMilestones,
      rows: filteredRows,
      summary,
    });
    // ZIP signature PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
    const ascii = Buffer.from(bytes).toString("latin1");
    expect(ascii).toContain("xl/worksheets/sheet1.xml");
    expect(ascii).toContain("xl/worksheets/sheet2.xml");
  });

  it("menulis kolom penilai per milestone di lembar detail Excel", () => {
    const { visibleMilestones, filteredRows, summary } = applyReportFilters(
      milestones,
      sampleRows,
      emptyFilters,
    );
    const bytes = Buffer.from(
      renderReportXlsx({
        eventTitle: "Desain Kantin Sekolah",
        organizationName: "SMK Nusantara",
        startsAt: null,
        endsAt: null,
        kkm: 75,
        generatedAt: new Date("2026-11-29T08:00:00Z"),
        filterSummary: "Semua peserta | Semua milestone",
        milestones: visibleMilestones,
        rows: filteredRows,
        summary,
      }),
    );
    // Local file header: ukuran terkompresi di offset 18, panjang nama 26, extra 28.
    const nameAt = bytes.indexOf("xl/worksheets/sheet2.xml", 0, "latin1");
    const header = nameAt - 30;
    const start =
      nameAt +
      bytes.readUInt16LE(header + 26) +
      bytes.readUInt16LE(header + 28);
    const raw = bytes.subarray(start, start + bytes.readUInt32LE(header + 18));
    const xml = (
      bytes.readUInt16LE(header + 8) === 0 ? raw : inflateRawSync(raw)
    ).toString("utf8");
    expect(xml).toContain("M1 Penilai");
    expect(xml).toContain("Rina Kusuma");
  });

  it("menghasilkan dokumen PDF valid dimulai dengan %PDF-", async () => {
    const { visibleMilestones, filteredRows, summary } = applyReportFilters(
      milestones,
      sampleRows,
      emptyFilters,
    );
    const bytes = await renderReportPdf({
      eventTitle: "Desain Kantin Sekolah — Batch 2",
      organizationName: "SMK Nusantara",
      startsAt: new Date("2026-11-01T00:00:00Z"),
      endsAt: new Date("2026-11-30T00:00:00Z"),
      kkm: 75,
      generatedAt: new Date("2026-11-29T08:00:00Z"),
      filterSummary: "Semua peserta | Semua milestone",
      milestones: visibleMilestones,
      rows: filteredRows,
      summary,
    });
    const header = Buffer.from(bytes.subarray(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(1000);
  });
});
