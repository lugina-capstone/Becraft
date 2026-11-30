import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: { submission: { count: vi.fn(), findMany: vi.fn() } },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: mocks.db }));

import { countPendingReview } from "@/lib/review-queue";

const event = { organizationId: "org", creatorId: "guru" };
const now = new Date("2026-11-29T00:00:00Z");

beforeEach(() => vi.clearAllMocks());

describe("countPendingReview", () => {
  it("hanya menghitung SUBMITTED bila tidak ada revisi lewat batas", async () => {
    mocks.db.submission.count.mockResolvedValue(3);
    mocks.db.submission.findMany.mockResolvedValueOnce([]);
    expect(await countPendingReview(event, now)).toBe(3);
    expect(mocks.db.submission.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.db.submission.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "REVISION_REQUESTED",
          revisionRequest: { dueAt: { lt: now } },
          milestone: { event },
        },
      }),
    );
  });

  it("menambahkan revisi lewat batas yang masih versi terbaru", async () => {
    mocks.db.submission.count.mockResolvedValue(1);
    mocks.db.submission.findMany
      .mockResolvedValueOnce([{ milestoneId: "m1", userId: "u1", version: 1 }])
      .mockResolvedValueOnce([]);
    expect(await countPendingReview(event, now)).toBe(2);
  });

  it("mengabaikan versi lama yang sudah disusul v2 SUBMITTED atau GRADED", async () => {
    // u1: v1 lewat batas, v2 SUBMITTED (sudah terhitung di `count`). u2: v1 lewat batas, v2 GRADED.
    // u3: v1 lewat batas tanpa versi baru.
    mocks.db.submission.count.mockResolvedValue(1);
    mocks.db.submission.findMany
      .mockResolvedValueOnce([
        { milestoneId: "m1", userId: "u1", version: 1 },
        { milestoneId: "m1", userId: "u2", version: 1 },
        { milestoneId: "m1", userId: "u3", version: 1 },
      ])
      .mockResolvedValueOnce([
        { milestoneId: "m1", userId: "u1" },
        { milestoneId: "m1", userId: "u2" },
      ]);
    expect(await countPendingReview(event, now)).toBe(2);
    expect(mocks.db.submission.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { milestoneId: "m1", userId: "u1", version: { gt: 1 } },
            { milestoneId: "m1", userId: "u2", version: { gt: 1 } },
            { milestoneId: "m1", userId: "u3", version: { gt: 1 } },
          ],
        },
      }),
    );
  });

  it("tetap menghitung revisi terbaru bila dua versi berturut-turut sama-sama lewat batas", async () => {
    // u1: v1 lewat batas, lalu kirim v2 yang juga diminta revisi dan lewat batas (belum ada v3).
    // u2: v1 dan v2 lewat batas, lalu v3 sudah dinilai.
    mocks.db.submission.count.mockResolvedValue(0);
    mocks.db.submission.findMany
      .mockResolvedValueOnce([
        { milestoneId: "m1", userId: "u1", version: 1 },
        { milestoneId: "m1", userId: "u1", version: 2 },
        { milestoneId: "m1", userId: "u2", version: 1 },
        { milestoneId: "m1", userId: "u2", version: 2 },
      ])
      .mockResolvedValueOnce([{ milestoneId: "m1", userId: "u2" }]);
    expect(await countPendingReview(event, now)).toBe(1);
    expect(mocks.db.submission.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { milestoneId: "m1", userId: "u1", version: { gt: 2 } },
            { milestoneId: "m1", userId: "u2", version: { gt: 2 } },
          ],
        },
      }),
    );
  });
});
