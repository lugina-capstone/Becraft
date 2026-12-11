import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = {
    event: { deleteMany: vi.fn() },
    material: { deleteMany: vi.fn() },
    certificateTemplate: { deleteMany: vi.fn() },
    file: { findMany: vi.fn(), deleteMany: vi.fn() },
    auditLog: { create: vi.fn() },
  };
  return {
    tx,
    db: {
      event: { findFirst: vi.fn() },
      material: { findFirst: vi.fn() },
      enrollment: { count: vi.fn(async () => 2) },
      team: { count: vi.fn(async () => 1) },
      submission: { count: vi.fn(async () => 3) },
      grade: { count: vi.fn(async () => 1) },
      certificate: { count: vi.fn(async () => 0) },
      materialEnrollment: { count: vi.fn(async () => 4) },
      eventMaterial: { count: vi.fn(async () => 1) },
      file: { findMany: vi.fn() },
      certificateTemplate: { findFirst: vi.fn() },
      $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)),
    },
    deleteObject: vi.fn(async (key: string) => {
      void key;
    }),
  };
});

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/storage", () => ({ deleteObject: mocks.deleteObject }));

import { purgeEvent, purgeMaterial } from "@/lib/purge";

const KEYS: Record<string, string> = { f1: "k1", f2: "k2", tf: "tk" };

beforeEach(() => {
  vi.clearAllMocks();
  // Bawaan: tidak ada berkas yang masih dirujuk data lain.
  // Pencarian kedua (tanpa filter rujukan) menanyakan baris yang masih tersisa.
  mocks.tx.file.findMany.mockImplementation(
    async (args: {
      where: { id: { in: string[] }; materialSection?: null };
    }) =>
      "materialSection" in args.where
        ? args.where.id.in.map((id) => ({ id, key: KEYS[id] }))
        : [],
  );
});

describe("purgeEvent", () => {
  const input = {
    organizationId: "org",
    eventId: "ev",
    title: "Lomba Desain",
    actorId: "admin",
  };

  it("tidak menghapus acara organisasi lain atau draf", async () => {
    mocks.db.event.findFirst.mockResolvedValue(null);
    expect(await purgeEvent(input)).toBeNull();
    expect(mocks.db.event.findFirst.mock.calls[0]?.[0].where).toEqual({
      id: "ev",
      organizationId: "org",
      title: "Lomba Desain",
      status: { not: "DRAFT" },
    });
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });

  it("menghapus acara, berkas, dan mencatat log audit", async () => {
    mocks.db.event.findFirst.mockResolvedValue({
      id: "ev",
      title: "Lomba Desain",
      creatorId: "guru",
      certificateTemplateId: null,
    });
    mocks.db.file.findMany.mockResolvedValue([
      { id: "f1", key: "k1" },
      { id: "f2", key: "k2" },
    ]);
    mocks.tx.event.deleteMany.mockResolvedValue({ count: 1 });
    const result = await purgeEvent(input);
    // Tanda tangan semua penanda tangan ikut dikumpulkan untuk dihapus.
    expect(mocks.db.file.findMany.mock.calls[0]?.[0].where.OR).toContainEqual({
      certificateSigner: { eventId: "ev" },
    });
    expect(result).toMatchObject({ title: "Lomba Desain", participants: 2 });
    expect(mocks.tx.event.deleteMany.mock.calls[0]?.[0].where).toEqual({
      id: "ev",
      organizationId: "org",
      title: "Lomba Desain",
      status: { not: "DRAFT" },
    });
    expect(mocks.tx.file.deleteMany.mock.calls[0]?.[0].where).toMatchObject({
      id: { in: ["f1", "f2"] },
      materialSection: null,
    });
    expect(mocks.tx.auditLog.create.mock.calls[0]?.[0].data).toMatchObject({
      actorId: "admin",
      action: "event.purged",
      targetId: "ev",
    });
    expect(mocks.deleteObject.mock.calls.map((c) => c[0])).toEqual([
      "k1",
      "k2",
    ]);
  });

  it("membiarkan berkas yang masih dirujuk data lain", async () => {
    mocks.db.event.findFirst.mockResolvedValue({
      id: "ev",
      title: "Lomba Desain",
      creatorId: "guru",
      certificateSignatureFileId: null,
      certificateTemplateId: null,
    });
    mocks.db.file.findMany.mockResolvedValue([
      { id: "f1", key: "k1" },
      { id: "f2", key: "k2" },
    ]);
    mocks.tx.file.findMany
      .mockResolvedValueOnce([{ id: "f2", key: "k2" }])
      .mockResolvedValueOnce([]);
    mocks.tx.event.deleteMany.mockResolvedValue({ count: 1 });
    await purgeEvent(input);
    expect(mocks.tx.file.findMany.mock.calls[0]?.[0].where).toMatchObject({
      id: { in: ["f1", "f2"] },
      milestoneAttachment: null,
      materialSection: null,
    });
    expect(mocks.tx.file.deleteMany.mock.calls[0]?.[0].where).toMatchObject({
      id: { in: ["f2"] },
    });
    expect(mocks.deleteObject.mock.calls.map((c) => c[0])).toEqual(["k2"]);
  });

  it("tidak membuang objek storage bila baris berkas batal terhapus", async () => {
    mocks.db.event.findFirst.mockResolvedValue({
      id: "ev",
      title: "Lomba Desain",
      creatorId: "guru",
      certificateSignatureFileId: null,
      certificateTemplateId: null,
    });
    mocks.db.file.findMany.mockResolvedValue([
      { id: "f1", key: "k1" },
      { id: "f2", key: "k2" },
    ]);
    mocks.tx.file.findMany
      .mockResolvedValueOnce([
        { id: "f1", key: "k1" },
        { id: "f2", key: "k2" },
      ])
      .mockResolvedValueOnce([{ id: "f1" }]);
    mocks.tx.event.deleteMany.mockResolvedValue({ count: 1 });
    await purgeEvent(input);
    expect(mocks.deleteObject.mock.calls.map((c) => c[0])).toEqual(["k2"]);
    expect(
      mocks.tx.auditLog.create.mock.calls[0]?.[0].data.metadata.files,
    ).toBe(1);
  });

  it("ikut menghapus templat unggahan yang hanya dipakai acara ini", async () => {
    mocks.db.event.findFirst.mockResolvedValue({
      id: "ev",
      title: "Lomba Desain",
      creatorId: "guru",
      certificateTemplateId: "tpl",
    });
    mocks.db.file.findMany.mockResolvedValue([]);
    mocks.db.certificateTemplate.findFirst.mockResolvedValue({
      id: "tpl",
      file: { id: "tf", key: "tk" },
    });
    mocks.tx.event.deleteMany.mockResolvedValue({ count: 1 });
    await purgeEvent(input);
    expect(mocks.tx.certificateTemplate.deleteMany).toHaveBeenCalled();
    expect(mocks.deleteObject).toHaveBeenCalledWith("tk");
  });

  it("tidak menyentuh storage bila acara sudah terhapus lebih dulu", async () => {
    mocks.db.event.findFirst.mockResolvedValue({
      id: "ev",
      title: "Lomba Desain",
      creatorId: "guru",
      certificateTemplateId: null,
    });
    mocks.db.file.findMany.mockResolvedValue([{ id: "f1", key: "k1" }]);
    mocks.tx.event.deleteMany.mockResolvedValue({ count: 0 });
    expect(await purgeEvent(input)).toBeNull();
    expect(mocks.deleteObject).not.toHaveBeenCalled();
    expect(mocks.tx.auditLog.create).not.toHaveBeenCalled();
  });
});

describe("purgeMaterial", () => {
  const input = {
    organizationId: "org",
    materialId: "mat",
    title: "Dasar Figma",
    actorId: "admin",
  };

  it("tidak menghapus materi organisasi lain atau draf", async () => {
    mocks.db.material.findFirst.mockResolvedValue(null);
    expect(await purgeMaterial(input)).toBeNull();
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });

  it("menghapus materi, berkas bagian, dan mencatat log audit", async () => {
    mocks.db.material.findFirst.mockResolvedValue({
      id: "mat",
      title: "Dasar Figma",
      trainerId: "trainer",
    });
    mocks.db.file.findMany.mockResolvedValue([{ id: "f1", key: "k1" }]);
    mocks.tx.material.deleteMany.mockResolvedValue({ count: 1 });
    const result = await purgeMaterial(input);
    expect(result).toMatchObject({ title: "Dasar Figma", participants: 4 });
    expect(mocks.tx.auditLog.create.mock.calls[0]?.[0].data).toMatchObject({
      action: "material.purged",
      targetId: "mat",
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("k1");
  });
});
