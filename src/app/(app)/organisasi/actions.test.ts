import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = {
    trainerRequest: { updateMany: vi.fn() },
    membership: { updateMany: vi.fn() },
  };
  return {
    tx,
    db: {
      organization: {
        findUniqueOrThrow: vi.fn(),
        updateMany: vi.fn(),
        update: vi.fn(),
      },
      file: { findFirst: vi.fn() },
      trainerRequest: { findFirst: vi.fn() },
      membership: { findFirst: vi.fn() },
      event: { findFirst: vi.fn(), count: vi.fn() },
      material: { findFirst: vi.fn(), count: vi.fn() },
      $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)),
    },
    notify: vi.fn(),
    sendNoticeEmail: vi.fn(),
    readObjectHead: vi.fn(),
    purgeEvent: vi.fn(),
    purgeMaterial: vi.fn(),
    eventPurgeSummary: vi.fn(),
    materialPurgeSummary: vi.fn(),
  };
});

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/notifications", () => ({
  notify: mocks.notify,
  notifyOrganizationAdmins: vi.fn(),
}));
vi.mock("@/lib/organization-access", () => ({
  requireOrganizationAdmin: vi.fn(async () => ({
    user: { id: "admin", name: "Siti Rahmawati" },
    organizationId: "org",
  })),
}));
vi.mock("@/lib/organization-email", () => ({
  sendNoticeEmail: mocks.sendNoticeEmail,
}));
vi.mock("@/lib/purge", () => ({
  purgeEvent: mocks.purgeEvent,
  purgeMaterial: mocks.purgeMaterial,
  eventPurgeSummary: mocks.eventPurgeSummary,
  materialPurgeSummary: mocks.materialPurgeSummary,
}));
vi.mock("@/lib/session", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/storage", () => ({
  deleteObject: vi.fn(),
  readObjectHead: mocks.readObjectHead,
}));

import {
  purgeEventAction,
  purgeMaterialAction,
  purgeSummaryAction,
  regenerateOrganizationCodeAction,
  reviewTrainerRequestAction,
  updateOrganizationLogoAction,
} from "@/app/(app)/organisasi/actions";

beforeEach(() => vi.clearAllMocks());

describe("regenerateOrganizationCodeAction", () => {
  it("menolak selama jeda 60 detik", async () => {
    mocks.db.organization.findUniqueOrThrow.mockResolvedValue({
      codeCreatedAt: new Date(),
    });
    const result = await regenerateOrganizationCodeAction();
    expect(result.error).toMatch(/Coba lagi dalam/);
    expect(mocks.db.organization.updateMany).not.toHaveBeenCalled();
  });

  it("mengganti kode setelah jeda, bersyarat pada kode yang dibaca", async () => {
    const codeCreatedAt = new Date(Date.now() - 61_000);
    mocks.db.organization.findUniqueOrThrow.mockResolvedValue({
      codeCreatedAt,
    });
    mocks.db.organization.updateMany.mockResolvedValue({ count: 1 });
    const result = await regenerateOrganizationCodeAction();
    expect(result.ok).toBe(true);
    expect(result.code).toBeTruthy();
    expect(mocks.db.organization.updateMany.mock.calls[0]?.[0].where).toEqual({
      id: "org",
      codeCreatedAt,
    });
  });

  it("menolak permintaan kedua yang bersamaan", async () => {
    mocks.db.organization.findUniqueOrThrow.mockResolvedValue({
      codeCreatedAt: new Date(Date.now() - 61_000),
    });
    mocks.db.organization.updateMany.mockResolvedValue({ count: 0 });
    const result = await regenerateOrganizationCodeAction();
    expect(result).toEqual({
      error: "Kode baru saja dibuat. Muat ulang halaman.",
    });
  });
});

describe("updateOrganizationLogoAction", () => {
  it("menolak berkas yang isinya bukan PNG/JPG", async () => {
    mocks.db.file.findFirst.mockResolvedValue({
      key: "k",
      size: 100,
      contentType: "image/png",
    });
    mocks.readObjectHead.mockResolvedValue(new TextEncoder().encode("<svg on"));
    const result = await updateOrganizationLogoAction("file");
    expect(result).toEqual({ error: "Logo harus PNG/JPG, maks. 2 MB." });
    expect(mocks.db.organization.update).not.toHaveBeenCalled();
  });
});

describe("reviewTrainerRequestAction", () => {
  it("menolak keputusan kedua tanpa mengirim notifikasi atau email", async () => {
    mocks.db.trainerRequest.findFirst.mockResolvedValue({
      id: "req",
      userId: "u",
      user: { name: "Andi", email: "andi@example.test" },
      organization: { name: "SMK" },
    });
    mocks.db.membership.findFirst.mockResolvedValue({ id: "m" });
    mocks.tx.trainerRequest.updateMany.mockResolvedValue({ count: 0 });
    const result = await reviewTrainerRequestAction("req", "approve");
    expect(result).toEqual({ error: "Pengajuan sudah ditinjau." });
    expect(mocks.tx.membership.updateMany).not.toHaveBeenCalled();
    expect(mocks.notify).not.toHaveBeenCalled();
    expect(mocks.sendNoticeEmail).not.toHaveBeenCalled();
  });

  it("menyertakan actorName saat menolak pengajuan Trainer", async () => {
    mocks.db.trainerRequest.findFirst.mockResolvedValue({
      id: "req",
      userId: "u",
      user: { name: "Rina", email: "rina@example.test" },
      organization: { name: "SMK" },
    });
    mocks.db.membership.findFirst.mockResolvedValue({ id: "m" });
    mocks.tx.trainerRequest.updateMany.mockResolvedValue({ count: 1 });
    const result = await reviewTrainerRequestAction(
      "req",
      "reject",
      "Materi serupa sudah tersedia di pustaka organisasi.",
    );
    expect(result).toEqual({ ok: true });
    expect(mocks.notify).toHaveBeenCalledWith(
      ["u"],
      "trainer-request.rejected",
      expect.objectContaining({
        actorName: "Siti Rahmawati",
        reason: "Materi serupa sudah tersedia di pustaka organisasi.",
      }),
    );
  });
});

describe("purgeEventAction", () => {
  it("hanya mencari acara terbit di organisasi admin", async () => {
    mocks.db.event.findFirst.mockResolvedValue(null);
    const result = await purgeEventAction("ev", "Lomba Desain");
    expect(result.error).toBe("Acara tidak ditemukan.");
    expect(mocks.db.event.findFirst.mock.calls[0]?.[0].where).toEqual({
      id: "ev",
      organizationId: "org",
      status: { not: "DRAFT" },
    });
    expect(mocks.purgeEvent).not.toHaveBeenCalled();
  });

  it("menolak bila judul yang diketik berbeda", async () => {
    mocks.db.event.findFirst.mockResolvedValue({ title: "Lomba Desain" });
    const result = await purgeEventAction("ev", "lomba desain");
    expect(result.error).toBe("Judul yang diketik tidak sama.");
    expect(mocks.purgeEvent).not.toHaveBeenCalled();
  });

  it("menghapus permanen atas nama admin setelah judul cocok", async () => {
    mocks.db.event.findFirst.mockResolvedValue({ title: "Lomba Desain" });
    mocks.purgeEvent.mockResolvedValue({ title: "Lomba Desain" });
    const result = await purgeEventAction("ev", " Lomba Desain ");
    expect(result).toEqual({ ok: true });
    expect(mocks.purgeEvent).toHaveBeenCalledWith({
      organizationId: "org",
      eventId: "ev",
      title: "Lomba Desain",
      actorId: "admin",
    });
  });
});

describe("purgeMaterialAction", () => {
  it("menolak bila judul yang diketik berbeda", async () => {
    mocks.db.material.findFirst.mockResolvedValue({ title: "Dasar Figma" });
    const result = await purgeMaterialAction("mat", "Dasar");
    expect(result.error).toBe("Judul yang diketik tidak sama.");
    expect(mocks.purgeMaterial).not.toHaveBeenCalled();
  });

  it("menghapus permanen materi organisasi admin setelah judul cocok", async () => {
    mocks.db.material.findFirst.mockResolvedValue({ title: "Dasar Figma" });
    mocks.purgeMaterial.mockResolvedValue({ title: "Dasar Figma" });
    const result = await purgeMaterialAction("mat", "Dasar Figma");
    expect(result).toEqual({ ok: true });
    expect(mocks.db.material.findFirst.mock.calls[0]?.[0].where).toEqual({
      id: "mat",
      organizationId: "org",
      status: { not: "DRAFT" },
    });
    expect(mocks.purgeMaterial).toHaveBeenCalledWith({
      organizationId: "org",
      materialId: "mat",
      title: "Dasar Figma",
      actorId: "admin",
    });
  });
});

describe("purgeSummaryAction", () => {
  it("tidak membuka rincian acara organisasi lain", async () => {
    mocks.db.event.count.mockResolvedValue(0);
    const result = await purgeSummaryAction("event", "ev");
    expect(result).toEqual({ error: "Acara tidak ditemukan." });
    expect(mocks.db.event.count.mock.calls[0]?.[0].where).toEqual({
      id: "ev",
      organizationId: "org",
      status: { not: "DRAFT" },
    });
    expect(mocks.eventPurgeSummary).not.toHaveBeenCalled();
  });

  it("merinci data acara yang ikut terhapus", async () => {
    mocks.db.event.count.mockResolvedValue(1);
    mocks.eventPurgeSummary.mockResolvedValue({
      participants: 2,
      teams: 1,
      submissions: 3,
      grades: 1,
      certificates: 0,
    });
    const result = await purgeSummaryAction("event", "ev");
    expect(result.lines?.slice(0, 3)).toEqual([
      "2 peserta dan 1 tim",
      "3 pengumpulan dan 1 nilai",
      "0 sertifikat",
    ]);
  });

  it("merinci data materi yang ikut terhapus", async () => {
    mocks.db.material.count.mockResolvedValue(1);
    mocks.materialPurgeSummary.mockResolvedValue({
      participants: 4,
      completed: 1,
      events: 2,
    });
    const result = await purgeSummaryAction("material", "mat");
    expect(result.lines?.[1]).toBe("Dilampirkan di 2 acara");
  });
});

describe("argumen aksi hapus permanen", () => {
  it("menolak ID yang bukan string", async () => {
    const filter = { not: "x" } as unknown as string;
    expect((await purgeEventAction(filter, "a")).error).toBe(
      "Acara tidak ditemukan.",
    );
    expect((await purgeMaterialAction(filter, "a")).error).toBe(
      "Materi tidak ditemukan.",
    );
    expect((await purgeSummaryAction("event", filter)).error).toBe(
      "Data tidak ditemukan.",
    );
    expect(mocks.db.event.findFirst).not.toHaveBeenCalled();
    expect(mocks.db.material.findFirst).not.toHaveBeenCalled();
    expect(mocks.db.event.count).not.toHaveBeenCalled();
  });
});
