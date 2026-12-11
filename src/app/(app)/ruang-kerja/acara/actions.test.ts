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
    file: {
      deleteMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    eventCertificateSigner: {
      findMany: vi.fn(),
      deleteMany: vi.fn(),
      createMany: vi.fn(),
    },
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
    mocks.db.file.findMany.mockResolvedValue([]);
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

  it("menghapus berkas tanda tangan semua penanda tangan", async () => {
    mocks.db.certificateTemplate.findFirst.mockResolvedValue(null);
    mocks.db.event.deleteMany.mockResolvedValue({ count: 1 });
    mocks.db.file.findMany.mockResolvedValue([
      { id: "ttd-1", key: "files/guru-1/ttd-1.png" },
      { id: "ttd-2", key: "files/guru-1/ttd-2.png" },
    ]);

    const res = await deleteEventAction("ev-1");

    expect(res.ok).toBe(true);
    expect(mocks.db.file.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { certificateSigner: { eventId: "ev-1" } },
      }),
    );
    expect(mocks.db.file.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["ttd-1", "ttd-2"] } },
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/ttd-1.png");
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/ttd-2.png");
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
  const signer = (name: string, signatureFileId: string | null = null) => ({
    name,
    title: "Dekan",
    signatureFileId,
  });
  const input = {
    kkm: 75,
    certificateEnabled: true,
    certificateMode: "details",
    certificateTemplateId: null,
    certificateTitle: "Sertifikat Penyelesaian",
    certificateIssuer: "Becraft",
    certificateSigners: [signer("Bu Sari", "ttd-baru")],
  };
  const draft = {
    user: { id: "guru-1", name: "Bu Sari" },
    organizationId: "org-1",
    event: {
      id: "ev-1",
      title: "Desain Kantin",
      status: "DRAFT",
      draftStep: 4,
      certificateTemplateId: null,
    },
  };
  const newFile = {
    id: "ttd-baru",
    key: "files/guru-1/ttd.png",
    size: 1000,
    contentType: "image/png",
  };
  const oldSigner = {
    name: "Bu Sari",
    signatureFile: { id: "ttd-lama", key: "files/guru-1/lama.png" },
  };

  beforeEach(() => {
    mocks.requireOwnEvent.mockResolvedValue(draft);
    mocks.readObjectHead.mockResolvedValue(PNG_HEAD);
    mocks.deleteObject.mockResolvedValue(undefined);
    mocks.db.eventCertificateSigner.findMany.mockResolvedValue([]);
  });

  it("menolak berkas yang bukan milik pengguna atau sudah dipakai", async () => {
    mocks.db.file.findFirst.mockResolvedValue(null);

    const res = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: [signer("Pak Dekan"), signer("Bu Sari", "ttd-baru")],
    });

    expect(res.fieldErrors?.["certificateSigners.1.signatureFileId"]).toMatch(
      /PNG atau JPG/,
    );
    expect(mocks.db.event.update).not.toHaveBeenCalled();
  });

  it("menolak berkas di atas 1 MB atau yang isinya bukan gambar", async () => {
    mocks.db.file.findFirst.mockResolvedValue({
      ...newFile,
      size: 2 * 1024 * 1024,
    });
    expect((await saveCertificateAction("ev-1", input)).ok).toBeUndefined();

    mocks.db.file.findFirst.mockResolvedValue(newFile);
    mocks.readObjectHead.mockResolvedValue(Uint8Array.from([0x25, 0x50]));
    expect((await saveCertificateAction("ev-1", input)).ok).toBeUndefined();

    // PNG kecil di disk tetapi berdimensi sangat besar membebani memori saat PDF dibuat.
    mocks.readObjectHead.mockResolvedValue(pngHead(20000, 20000));
    expect((await saveCertificateAction("ev-1", input)).ok).toBeUndefined();
    expect(mocks.db.event.update).not.toHaveBeenCalled();
  });

  it("menolak penanda tangan keempat, nama kosong, dan berkas yang dipakai dua kali", async () => {
    mocks.db.file.findFirst.mockResolvedValue(newFile);

    const four = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: ["A", "B", "C", "D"].map((name) => signer(name)),
    });
    expect(four.fieldErrors?.certificateSigners).toMatch(/Maksimal 3/);

    const unnamed = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: [signer("Pak Dekan"), signer(" ")],
    });
    expect(unnamed.fieldErrors?.["certificateSigners.1.name"]).toMatch(
      /wajib diisi/,
    );

    const reused = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: [
        signer("Pak Dekan", "ttd-baru"),
        signer("Bu Sari", "ttd-baru"),
      ],
    });
    expect(
      reused.fieldErrors?.["certificateSigners.1.signatureFileId"],
    ).toBeDefined();
    expect(mocks.db.event.update).not.toHaveBeenCalled();
  });

  it("menyimpan tiga penanda tangan berurutan dengan jabatan masing-masing", async () => {
    mocks.db.file.findFirst.mockImplementation(
      async ({ where }: { where: { id: string } }) => ({
        ...newFile,
        id: where.id,
      }),
    );

    const res = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: [
        signer("Pak Dekan", "ttd-1"),
        { name: "Bu Ketua", title: "", signatureFileId: null },
        signer("Pak Rektor", "ttd-3"),
      ],
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.eventCertificateSigner.deleteMany).toHaveBeenCalledWith({
      where: { eventId: "ev-1" },
    });
    expect(mocks.db.eventCertificateSigner.createMany).toHaveBeenCalledWith({
      data: [
        {
          eventId: "ev-1",
          position: 0,
          name: "Pak Dekan",
          title: "Dekan",
          signatureFileId: "ttd-1",
        },
        {
          eventId: "ev-1",
          position: 1,
          name: "Bu Ketua",
          title: null,
          signatureFileId: null,
        },
        {
          eventId: "ev-1",
          position: 2,
          name: "Pak Rektor",
          title: "Dekan",
          signatureFileId: "ttd-3",
        },
      ],
    });
    expect(mocks.deleteObject).not.toHaveBeenCalled();
  });

  it("menyimpan tanda tangan baru dan menghapus berkas lama", async () => {
    mocks.db.eventCertificateSigner.findMany.mockResolvedValue([oldSigner]);
    mocks.db.file.findFirst.mockResolvedValue(newFile);

    const res = await saveCertificateAction("ev-1", input);

    expect(res.ok).toBe(true);
    expect(mocks.db.eventCertificateSigner.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ signatureFileId: "ttd-baru" })],
    });
    expect(mocks.db.file.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["ttd-lama"] } },
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/lama.png");
  });

  it("mempertahankan tanda tangan yang tidak diganti tanpa memeriksa ulang berkasnya", async () => {
    mocks.db.eventCertificateSigner.findMany.mockResolvedValue([oldSigner]);

    const res = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: [signer("Pak Dekan"), signer("Bu Sari", "ttd-lama")],
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.file.findFirst).not.toHaveBeenCalled();
    expect(mocks.db.file.deleteMany).not.toHaveBeenCalled();
    expect(mocks.deleteObject).not.toHaveBeenCalled();
  });

  it("mengisi nama tunggal yang dikosongkan dengan nama pembuat acara", async () => {
    mocks.db.eventCertificateSigner.findMany.mockResolvedValue([
      { name: "Pak Lama", signatureFile: null },
    ]);

    const res = await saveCertificateAction("ev-1", {
      ...input,
      certificateSigners: [{ name: "", title: "", signatureFileId: null }],
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.eventCertificateSigner.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ name: "Bu Sari", title: null })],
    });
  });

  it("melepas tanda tangan saat sertifikat dimatikan", async () => {
    mocks.db.eventCertificateSigner.findMany.mockResolvedValue([oldSigner]);

    const res = await saveCertificateAction("ev-1", {
      ...input,
      certificateEnabled: false,
      certificateSigners: [signer("Bu Sari", "ttd-lama")],
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.eventCertificateSigner.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ signatureFileId: null })],
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("files/guru-1/lama.png");
  });
});
