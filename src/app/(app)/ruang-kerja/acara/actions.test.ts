import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    event: { update: vi.fn(), deleteMany: vi.fn() },
    enrollment: { findMany: vi.fn(), count: vi.fn() },
    eventMaterial: { findMany: vi.fn() },
    certificateTemplate: { findFirst: vi.fn(), deleteMany: vi.fn() },
    file: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
  requireOwnEvent: vi.fn(),
  notify: vi.fn(),
  deleteObject: vi.fn(),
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
  deleteObject: mocks.deleteObject,
  readObjectHead: vi.fn(),
}));

import {
  closeEventAction,
  deleteEventAction,
} from "@/app/(app)/ruang-kerja/acara/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.$transaction.mockImplementation(
    (run: (tx: typeof mocks.db) => unknown) => run(mocks.db),
  );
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

describe("deleteEventAction", () => {
  const template = {
    id: "tpl-1",
    file: { id: "file-1", key: "files/guru-1/templat.pdf" },
  };

  beforeEach(() => {
    mocks.requireOwnEvent.mockResolvedValue({
      user: { id: "guru-1", name: "Bu Sari" },
      organizationId: "org-1",
      event: {
        id: "ev-1",
        title: "Desain Kantin",
        status: "DRAFT",
        certificateTemplateId: "tpl-1",
      },
    });
    mocks.db.enrollment.count.mockResolvedValue(0);
    mocks.db.eventMaterial.findMany.mockResolvedValue([]);
    mocks.db.event.deleteMany.mockResolvedValue({ count: 1 });
    mocks.deleteObject.mockResolvedValue(undefined);
  });

  it("menghapus templat unggahan, baris berkas, dan objek storage", async () => {
    mocks.db.certificateTemplate.findFirst.mockResolvedValue(template);

    const res = await deleteEventAction("ev-1");

    expect(res.ok).toBe(true);
    expect(mocks.db.certificateTemplate.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "tpl-1",
          layout: "custom",
          events: { every: { id: "ev-1" } },
          certificates: { none: {} },
        },
      }),
    );
    expect(mocks.db.certificateTemplate.deleteMany).toHaveBeenCalledWith({
      where: { id: "tpl-1" },
    });
    expect(mocks.db.file.deleteMany).toHaveBeenCalledWith({
      where: { id: "file-1" },
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/templat.pdf");
  });

  it("tidak menyentuh templat bawaan atau templat yang masih dipakai", async () => {
    mocks.db.certificateTemplate.findFirst.mockResolvedValue(null);

    const res = await deleteEventAction("ev-1");

    expect(res.ok).toBe(true);
    expect(mocks.db.certificateTemplate.deleteMany).not.toHaveBeenCalled();
    expect(mocks.db.file.deleteMany).not.toHaveBeenCalled();
    expect(mocks.deleteObject).not.toHaveBeenCalled();
  });

  it("membiarkan templat jika acara batal dihapus karena baru diikuti peserta", async () => {
    mocks.db.certificateTemplate.findFirst.mockResolvedValue(template);
    mocks.db.event.deleteMany.mockResolvedValue({ count: 0 });

    const res = await deleteEventAction("ev-1");

    expect(res.error).toMatch(/baru saja diikuti/);
    expect(mocks.db.certificateTemplate.deleteMany).not.toHaveBeenCalled();
    expect(mocks.deleteObject).not.toHaveBeenCalled();
  });

  it("tetap berhasil dan mencatat log saat objek storage gagal dihapus", async () => {
    mocks.db.certificateTemplate.findFirst.mockResolvedValue(template);
    mocks.deleteObject.mockRejectedValue(new Error("storage mati"));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await deleteEventAction("ev-1");

    expect(res.ok).toBe(true);
    expect(logged.mock.calls[0]!.join(" ")).toContain("file-1");
    expect(logged.mock.calls[0]!.join(" ")).toContain("storage mati");
    logged.mockRestore();
  });
});
