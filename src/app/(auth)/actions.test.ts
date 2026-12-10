import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    organization: { findUnique: vi.fn(), create: vi.fn() },
    membership: { deleteMany: vi.fn(), create: vi.fn() },
    materialEnrollment: { deleteMany: vi.fn() },
    notification: { deleteMany: vi.fn() },
    session: { deleteMany: vi.fn() },
    account: { deleteMany: vi.fn() },
    teamInvite: { updateMany: vi.fn() },
    certificate: { deleteMany: vi.fn() },
    gradeDraft: { deleteMany: vi.fn() },
    user: { update: vi.fn(), count: vi.fn() },
    file: { delete: vi.fn() },
    enrollment: { count: vi.fn() },
    $transaction: vi.fn(),
  },
  requireUser: vi.fn(),
  deleteObject: vi.fn(),
  verifyHuman: vi.fn(),
  signInEmail: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: { api: { signInEmail: mocks.signInEmail } },
}));
vi.mock("@/lib/turnstile", () => ({ verifyHuman: mocks.verifyHuman }));
vi.mock("@/lib/auth-rate-limit", () => ({ limitAuthAction: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/notifications", () => ({
  notifyAdministrators: vi.fn(),
  notifyOrganizationAdmins: vi.fn(),
}));
vi.mock("@/lib/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage", () => ({ deleteObject: mocks.deleteObject }));

import { limitAuthAction } from "@/lib/auth-rate-limit";
import {
  createOrganizationAction,
  deleteAccountAction,
  joinOrganizationAction,
  joinOrganizationWithGoogleAction,
  registerOrganizationWithGoogleAction,
  signInAction,
} from "@/app/(auth)/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.$transaction.mockImplementation(
    (run: (tx: typeof mocks.db) => unknown) => run(mocks.db),
  );
  mocks.db.enrollment.count.mockResolvedValue(0);
  mocks.db.user.update.mockResolvedValue({ avatar: null });
  mocks.deleteObject.mockResolvedValue(undefined);
});

describe("akun Peserta tanpa riwayat organisasi", () => {
  beforeEach(() =>
    mocks.requireUser.mockResolvedValue({
      id: "peserta",
      email: "p@x.id",
      membership: null,
    }),
  );

  it("tidak bisa bergabung dengan kode organisasi", async () => {
    const result = await joinOrganizationAction("ABC123");
    expect(result?.error).toMatch(/Akun Peserta tidak bisa bergabung/);
    expect(mocks.db.organization.findUnique).not.toHaveBeenCalled();
    expect(mocks.db.membership.create).not.toHaveBeenCalled();
    expect(mocks.db.membership.deleteMany).not.toHaveBeenCalled();
  });

  it("tidak bisa mendaftarkan organisasi baru", async () => {
    const result = await createOrganizationAction({});
    expect(result?.error).toMatch(/Akun Peserta tidak bisa bergabung/);
    expect(mocks.db.membership.deleteMany).not.toHaveBeenCalled();
  });
});

describe("akun yang masih aktif di organisasi", () => {
  it("tetap ditolak", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "guru",
      membership: { status: "ACTIVE" },
    });
    const result = await joinOrganizationAction("ABC123");
    expect(result?.error).toBe("Akun ini masih tergabung di organisasi.");
  });
});

describe("deleteAccountAction", () => {
  const input = { email: "p@x.id", confirmed: true };

  it("mengizinkan Peserta menghapus akunnya dan melepas emailnya", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "peserta",
      email: "p@x.id",
      isAdministrator: false,
      membership: null,
    });
    await deleteAccountAction(input);
    expect(mocks.db.$transaction).toHaveBeenCalled();
    expect(mocks.db.certificate.deleteMany).toHaveBeenCalledWith({
      where: { enrollment: { userId: "peserta" } },
    });
    expect(mocks.db.gradeDraft.deleteMany).toHaveBeenCalledWith({
      where: { graderId: "peserta" },
    });
    expect(mocks.db.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "DELETED",
          email: "deleted+peserta@becraft.invalid",
        }),
      }),
    );
  });

  it("menghapus foto profil dari database dan storage", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "peserta",
      email: "p@x.id",
      isAdministrator: false,
      membership: null,
    });
    mocks.db.user.update.mockResolvedValue({
      avatar: { id: "file-1", key: "uploads/peserta/foto.png" },
    });
    await deleteAccountAction(input);
    expect(mocks.db.file.delete).toHaveBeenCalledWith({
      where: { id: "file-1" },
    });
    expect(mocks.deleteObject).toHaveBeenCalledWith("uploads/peserta/foto.png");
  });

  it("tetap menghapus akun tanpa foto profil atau saat storage gagal", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "peserta",
      email: "p@x.id",
      isAdministrator: false,
      membership: null,
    });
    await deleteAccountAction(input);
    expect(mocks.db.file.delete).not.toHaveBeenCalled();
    expect(mocks.deleteObject).not.toHaveBeenCalled();

    mocks.db.user.update.mockResolvedValue({
      avatar: { id: "file-1", key: "uploads/peserta/foto.png" },
    });
    mocks.deleteObject.mockRejectedValue(new Error("storage mati"));
    await expect(deleteAccountAction(input)).resolves.toBeUndefined();
  });

  it("menolak Peserta yang masih terdaftar di acara yang belum selesai", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "peserta",
      email: "p@x.id",
      isAdministrator: false,
      membership: null,
    });
    mocks.db.enrollment.count.mockResolvedValue(1);
    expect((await deleteAccountAction(input))?.error).toMatch(/belum selesai/);
    expect(mocks.db.enrollment.count).toHaveBeenCalledWith({
      where: {
        userId: "peserta",
        event: expect.objectContaining({ status: "PUBLISHED" }),
      },
    });
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });

  it("menolak anggota organisasi aktif dan Administrator", async () => {
    mocks.requireUser.mockResolvedValue({
      id: "guru",
      email: "p@x.id",
      isAdministrator: false,
      membership: { status: "ACTIVE" },
    });
    expect((await deleteAccountAction(input))?.error).toMatch(/Hapus akun/);
    mocks.requireUser.mockResolvedValue({
      id: "admin",
      email: "p@x.id",
      isAdministrator: true,
      membership: null,
    });
    expect((await deleteAccountAction(input))?.error).toMatch(/Hapus akun/);
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });
});

describe("akun Google di jalur organisasi", () => {
  const organization = {
    name: " Rina ",
    terms: true,
    organizationType: "LEMBAGA",
    organizationName: "Lembaga Kursus Rina",
  };

  beforeEach(() => {
    mocks.requireUser.mockResolvedValue({
      id: "google",
      email: "rina@gmail.com",
      membership: null,
    });
    mocks.db.user.count.mockResolvedValue(1);
    mocks.db.organization.create.mockResolvedValue({ id: "org" });
  });

  it("akun Google baru mendaftarkan organisasi tanpa kata sandi dan OTP", async () => {
    const result = await registerOrganizationWithGoogleAction(organization);
    expect(result).toEqual({ ok: true, email: "rina@gmail.com" });
    expect(mocks.db.organization.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: "Lembaga Kursus Rina",
          contactEmail: "rina@gmail.com",
          members: {
            create: { userId: "google", role: "TRAINER", isAdmin: true },
          },
        }),
      }),
    );
    expect(mocks.db.user.update).toHaveBeenCalledWith({
      where: { id: "google" },
      data: { name: "Rina", profileCompletedAt: expect.any(Date) },
    });
  });

  it("akun Google baru bergabung dengan kode organisasi yang aktif", async () => {
    mocks.db.organization.findUnique.mockResolvedValue({
      id: "org",
      status: "APPROVED",
      codeCreatedAt: new Date(),
    });
    await joinOrganizationWithGoogleAction({
      name: "Rina",
      terms: true,
      code: "abc123",
    });
    expect(mocks.db.organization.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { code: "ABC123" } }),
    );
    expect(mocks.db.membership.create).toHaveBeenCalledWith({
      data: { userId: "google", organizationId: "org", role: "GURU" },
    });
  });

  it("menolak kode organisasi yang lebih tua dari 30 hari", async () => {
    mocks.db.organization.findUnique.mockResolvedValue({
      id: "org",
      status: "APPROVED",
      codeCreatedAt: new Date(Date.now() - 31 * 86_400_000),
    });
    const result = await joinOrganizationWithGoogleAction({
      name: "Rina",
      terms: true,
      code: "ABC123",
    });
    expect(result?.fieldErrors?.code).toMatch(/kedaluwarsa/);
    expect(mocks.db.membership.create).not.toHaveBeenCalled();
  });

  it("menolak kode organisasi yang belum disetujui", async () => {
    mocks.db.organization.findUnique.mockResolvedValue({
      id: "org",
      status: "PENDING",
    });
    const result = await joinOrganizationWithGoogleAction({
      name: "Rina",
      terms: true,
      code: "ABC123",
    });
    expect(result?.fieldErrors?.code).toBeDefined();
    expect(mocks.db.membership.create).not.toHaveBeenCalled();
  });

  it("mewajibkan persetujuan ketentuan dan data organisasi", async () => {
    const result = await registerOrganizationWithGoogleAction({
      name: "Rina",
      terms: false,
    });
    expect(result.fieldErrors).toMatchObject({
      terms: expect.any(String),
      organizationType: expect.any(String),
    });
    expect(mocks.db.organization.create).not.toHaveBeenCalled();
  });

  it("membatasi jumlah percobaan kode organisasi", async () => {
    vi.mocked(limitAuthAction).mockResolvedValueOnce(
      "Terlalu banyak percobaan.",
    );
    const result = await joinOrganizationWithGoogleAction({
      name: "Rina",
      terms: true,
      code: "ABC123",
    });
    expect(result?.error).toMatch(/Terlalu banyak/);
    expect(mocks.db.organization.findUnique).not.toHaveBeenCalled();
  });

  it("menolak akun yang sudah terdaftar", async () => {
    mocks.db.user.count.mockResolvedValue(0);
    const created = await registerOrganizationWithGoogleAction(organization);
    const joined = await joinOrganizationWithGoogleAction({
      name: "Rina",
      terms: true,
      code: "ABC123",
    });
    expect(created.error).toMatch(/sudah terdaftar/);
    expect(joined?.error).toMatch(/sudah terdaftar/);
    expect(mocks.db.organization.create).not.toHaveBeenCalled();
    expect(mocks.db.membership.create).not.toHaveBeenCalled();
  });
});

describe("signInAction", () => {
  const input = { email: "Rina@Gmail.com", password: "rahasia" };

  it("menolak bot sebelum kata sandi diperiksa", async () => {
    mocks.verifyHuman.mockResolvedValueOnce("Permintaan tidak dapat diproses.");
    const result = await signInAction(input, undefined, { website: "spam" });
    expect(result).toMatchObject({ code: "RATE_LIMITED" });
    expect(mocks.verifyHuman).toHaveBeenCalledWith({ website: "spam" });
    expect(mocks.signInEmail).not.toHaveBeenCalled();
  });

  it("membatasi percobaan per pasangan IP dan email", async () => {
    vi.mocked(limitAuthAction).mockImplementation(async (action) =>
      action === "signInEmail" ? "Terlalu banyak percobaan." : null,
    );
    const result = await signInAction(input);
    expect(limitAuthAction).toHaveBeenCalledWith(
      "signInEmail",
      "rina@gmail.com",
    );
    expect(result.error).toMatch(/Terlalu banyak/);
    expect(mocks.signInEmail).not.toHaveBeenCalled();
    vi.mocked(limitAuthAction).mockReset();
  });
});
