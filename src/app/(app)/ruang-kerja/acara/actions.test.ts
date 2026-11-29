import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    event: { update: vi.fn() },
    enrollment: { findMany: vi.fn() },
  },
  requireOwnEvent: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/event-publish", () => ({ publishIssues: vi.fn() }));
vi.mock("@/lib/notifications", () => ({ notify: mocks.notify }));
vi.mock("@/lib/teacher-access", () => ({
  requireOwnEvent: mocks.requireOwnEvent,
  requireTeacher: vi.fn(),
}));
vi.mock("@/lib/storage", () => ({
  deleteObject: vi.fn(),
  readObjectHead: vi.fn(),
}));

import { closeEventAction } from "@/app/(app)/ruang-kerja/acara/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireOwnEvent.mockResolvedValue({
    user: { id: "guru-1", name: "Bu Sari" },
    organizationId: "org-1",
    event: { id: "ev-1", title: "Desain Kantin", status: "PUBLISHED" },
  });
});

describe("closeEventAction", () => {
  it("menolak alasan penutupan yang terlalu pendek", async () => {
    const res = await closeEventAction("ev-1", "Selesai");
    expect(res.ok).toBeUndefined();
    expect(res.fieldErrors?.closeReason).toMatch(/minimal 10/);
    expect(mocks.db.event.update).not.toHaveBeenCalled();
  });

  it("menyimpan closeReason dan mengirim notifikasi event.closed ke peserta", async () => {
    mocks.db.enrollment.findMany.mockResolvedValue([
      { userId: "u-1" },
      { userId: "u-2" },
    ]);

    const reason =
      "Seluruh kelompok sudah presentasi akhir lebih cepat dari jadwal.";
    const res = await closeEventAction("ev-1", reason);

    expect(res.ok).toBe(true);
    expect(mocks.db.event.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ev-1" },
        data: expect.objectContaining({
          status: "CLOSED",
          closeReason: reason,
        }),
      }),
    );
    expect(mocks.notify).toHaveBeenCalledWith(["u-1", "u-2"], "event.closed", {
      eventId: "ev-1",
      eventTitle: "Desain Kantin",
      reason,
    });
  });
});
