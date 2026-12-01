import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    event: { update: vi.fn(), deleteMany: vi.fn() },
    enrollment: { findMany: vi.fn(), count: vi.fn() },
    eventMaterial: { findMany: vi.fn() },
    certificateTemplate: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
    },
    file: { deleteMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() },
    $transaction: vi.fn(),
  },
  requireOwnEvent: vi.fn(),
  notify: vi.fn(),
  deleteObject: vi.fn(),
  readObjectHead: vi.fn(),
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
  readObjectHead: mocks.readObjectHead,
}));

import {
  closeEventAction,
  deleteEventAction,
  saveCertificateAction,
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

describe("saveCertificateAction: tanda tangan", () => {
  /** 24 byte awal PNG dengan lebar dan tinggi di IHDR. */
  const pngHead = (width: number, height: number) => {
    const head = new Uint8Array(24);
    head.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(head.buffer);
    view.setUint32(16, width);
    view.setUint32(20, height);
    return head;
  };
  const PNG_HEAD = pngHead(600, 240);
  const input = {
    kkm: 75,
    certificateEnabled: true,
    certificateMode: "details",
    certificateTemplateId: null,
    certificateTitle: "Sertifikat Penyelesaian",
    certificateIssuer: "Becraft",
    certificateSigner: "Bu Sari",
    certificateSignatureFileId: "ttd-baru",
  };
  const draft = (certificateSignatureFileId: string | null) => ({
    user: { id: "guru-1", name: "Bu Sari" },
    organizationId: "org-1",
    event: {
      id: "ev-1",
      title: "Desain Kantin",
      status: "DRAFT",
      draftStep: 4,
      certificateTemplateId: null,
      certificateSignatureFileId,
    },
  });

  beforeEach(() => {
    mocks.requireOwnEvent.mockResolvedValue(draft(null));
    mocks.readObjectHead.mockResolvedValue(PNG_HEAD);
    mocks.deleteObject.mockResolvedValue(undefined);
  });

  it("menolak berkas yang bukan milik pengguna atau sudah dipakai", async () => {
    mocks.db.file.findFirst.mockResolvedValue(null);

    const res = await saveCertificateAction("ev-1", input);

    expect(res.fieldErrors?.certificateSignatureFileId).toMatch(/PNG atau JPG/);
    expect(mocks.db.event.update).not.toHaveBeenCalled();
  });

  it("menolak berkas di atas 1 MB atau yang isinya bukan gambar", async () => {
    const file = {
      id: "ttd-baru",
      key: "files/guru-1/ttd.png",
      size: 2 * 1024 * 1024,
      contentType: "image/png",
    };
    mocks.db.file.findFirst.mockResolvedValue(file);
    expect((await saveCertificateAction("ev-1", input)).ok).toBeUndefined();

    mocks.db.file.findFirst.mockResolvedValue({ ...file, size: 1000 });
    mocks.readObjectHead.mockResolvedValue(Uint8Array.from([0x25, 0x50]));
    expect((await saveCertificateAction("ev-1", input)).ok).toBeUndefined();

    // PNG kecil di disk tetapi berdimensi sangat besar membebani memori saat PDF dibuat.
    mocks.readObjectHead.mockResolvedValue(pngHead(20000, 20000));
    expect((await saveCertificateAction("ev-1", input)).ok).toBeUndefined();
    expect(mocks.db.event.update).not.toHaveBeenCalled();
  });

  it("menyimpan tanda tangan baru dan menghapus berkas lama", async () => {
    mocks.requireOwnEvent.mockResolvedValue(draft("ttd-lama"));
    mocks.db.file.findFirst.mockResolvedValue({
      id: "ttd-baru",
      key: "files/guru-1/ttd.png",
      size: 1000,
      contentType: "image/png",
    });
    mocks.db.file.findUnique.mockResolvedValue({
      id: "ttd-lama",
      key: "files/guru-1/lama.png",
    });

    const res = await saveCertificateAction("ev-1", input);

    expect(res.ok).toBe(true);
    expect(mocks.db.event.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          certificateSignatureFileId: "ttd-baru",
        }),
      }),
    );
    expect(mocks.db.file.deleteMany).toHaveBeenCalledWith({
      where: { id: "ttd-lama" },
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/lama.png");
  });

  it("melepas tanda tangan saat sertifikat dimatikan", async () => {
    mocks.requireOwnEvent.mockResolvedValue(draft("ttd-lama"));
    mocks.db.file.findUnique.mockResolvedValue({
      id: "ttd-lama",
      key: "files/guru-1/lama.png",
    });

    const res = await saveCertificateAction("ev-1", {
      ...input,
      certificateEnabled: false,
      certificateSignatureFileId: "ttd-lama",
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.event.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ certificateSignatureFileId: null }),
      }),
    );
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/lama.png");
  });
});
