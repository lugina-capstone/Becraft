import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    enrollment: { findUnique: vi.fn() },
    milestone: { findMany: vi.fn() },
    certificate: { update: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  },
  notify: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/notifications", () => ({ notify: mocks.notify }));
vi.mock("@/lib/session", () => ({ requirePermission: vi.fn() }));

import { issueCertificateIfEligible } from "@/lib/assessment";

function graded(score: number | null) {
  return {
    survey: null,
    submissions: [
      score === null
        ? { status: "SUBMITTED", grade: null }
        : { status: "GRADED", grade: { score } },
    ],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.enrollment.findUnique.mockResolvedValue({
    id: "en-1",
    certificate: { id: "cert-1", finalScore: 80 },
    event: { title: "Acara", certificateEnabled: true, kkm: 75 },
    user: { name: "Dimas", status: "ACTIVE" },
  });
});

describe("issueCertificateIfEligible dengan sertifikat yang sudah terbit", () => {
  it("memperbarui nilai akhir saat nilai terbaru berbeda", async () => {
    mocks.db.milestone.findMany.mockResolvedValue([graded(90), graded(90)]);
    await issueCertificateIfEligible("ev-1", "u-1");
    expect(mocks.db.certificate.update).toHaveBeenCalledWith({
      where: { id: "cert-1" },
      data: { finalScore: 90 },
    });
    expect(mocks.db.certificate.create).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("tidak mengubah apa pun saat nilai sama", async () => {
    mocks.db.milestone.findMany.mockResolvedValue([graded(80), graded(80)]);
    await issueCertificateIfEligible("ev-1", "u-1");
    expect(mocks.db.certificate.update).not.toHaveBeenCalled();
  });

  it("tidak mengubah apa pun saat revisi belum dinilai atau nilai di bawah KKM", async () => {
    mocks.db.milestone.findMany.mockResolvedValue([graded(90), graded(null)]);
    await issueCertificateIfEligible("ev-1", "u-1");
    mocks.db.milestone.findMany.mockResolvedValue([graded(60), graded(60)]);
    await issueCertificateIfEligible("ev-1", "u-1");
    expect(mocks.db.certificate.update).not.toHaveBeenCalled();
  });
});
