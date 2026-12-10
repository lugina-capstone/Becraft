import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    milestone: { findFirst: vi.fn() },
    enrollment: { findUnique: vi.fn() },
    participantMilestoneReview: {
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
  requireOwnAssessableEvent: vi.fn(),
}));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/assessment", () => ({
  requireOwnAssessableEvent: mocks.requireOwnAssessableEvent,
}));

import { saveParticipantReviewAction } from "@/app/(app)/ruang-kerja/peserta/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireOwnAssessableEvent.mockResolvedValue({
    user: { id: "guru-1" },
    organizationId: "org-1",
    event: { id: "ev-1", title: "Desain Kantin" },
  });
});

describe("saveParticipantReviewAction", () => {
  it("menyimpan status Sudah ditinjau dan catatan internal pada participant_milestone_reviews", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({ id: "m-1" });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });

    const res = await saveParticipantReviewAction({
      eventId: "ev-1",
      milestoneId: "m-1",
      userId: "u-1",
      reviewed: true,
      internalNote: "Perlu pendampingan tambahan di sesi wawancara.",
    });

    expect(res.ok).toBe(true);
    expect(res.reviewedAt).toBeTruthy();
    expect(mocks.db.participantMilestoneReview.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { milestoneId_userId: { milestoneId: "m-1", userId: "u-1" } },
        create: expect.objectContaining({
          reviewedById: "guru-1",
          internalNote: "Perlu pendampingan tambahan di sesi wawancara.",
        }),
      }),
    );
  });

  it("menghapus baris tinjauan bila status tidak ditinjau dan catatan dikosongkan", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({ id: "m-1" });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });

    const res = await saveParticipantReviewAction({
      eventId: "ev-1",
      milestoneId: "m-1",
      userId: "u-1",
      reviewed: false,
      internalNote: "   ",
    });

    expect(res.ok).toBe(true);
    expect(res.reviewedAt).toBeNull();
    expect(mocks.db.participantMilestoneReview.deleteMany).toHaveBeenCalledWith(
      { where: { milestoneId: "m-1", userId: "u-1" } },
    );
    expect(mocks.db.participantMilestoneReview.upsert).not.toHaveBeenCalled();
  });

  it("menolak bila peserta tidak terdaftar di acara", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({ id: "m-1" });
    mocks.db.enrollment.findUnique.mockResolvedValue(null);

    const res = await saveParticipantReviewAction({
      eventId: "ev-1",
      milestoneId: "m-1",
      userId: "u-999",
      reviewed: true,
      internalNote: "",
    });

    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/tidak ditemukan/);
  });
});
