import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getObjectInfo: vi.fn(),
  db: { certificate: { findUnique: vi.fn() } },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/storage", () => ({ getObjectInfo: mocks.getObjectInfo }));

import {
  loadCertificate,
  previewCustomTemplate,
  type CertificateData,
} from "@/lib/certificate";
import { DEFAULT_CERTIFICATE_LAYOUT } from "@/lib/certificate-layout";
import type { CurrentUser } from "@/lib/session";

const customTemplate = {
  fileId: "file-1",
  fileKey: "files/guru-1/templat.png",
  contentType: "image/png",
  layoutConfig: DEFAULT_CERTIFICATE_LAYOUT,
};
const data = (template: typeof customTemplate | null) =>
  ({ customTemplate: template }) as CertificateData;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("previewCustomTemplate", () => {
  it("mengembalikan templat kustom tanpa key storage jika berkasnya ada", async () => {
    mocks.getObjectInfo.mockResolvedValue({ size: 10 });

    expect(await previewCustomTemplate(data(customTemplate))).toEqual({
      fileId: "file-1",
      contentType: "image/png",
      layoutConfig: DEFAULT_CERTIFICATE_LAYOUT,
    });
    expect(mocks.getObjectInfo).toHaveBeenCalledWith(
      "files/guru-1/templat.png",
    );
  });

  it("memakai tampilan bawaan jika berkas hilang atau storage gagal", async () => {
    mocks.getObjectInfo.mockResolvedValue(null);
    expect(await previewCustomTemplate(data(customTemplate))).toBeNull();

    mocks.getObjectInfo.mockRejectedValue(new Error("storage mati"));
    expect(await previewCustomTemplate(data(customTemplate))).toBeNull();
  });

  it("tidak memeriksa storage untuk templat bawaan", async () => {
    expect(await previewCustomTemplate(data(null))).toBeNull();
    expect(mocks.getObjectInfo).not.toHaveBeenCalled();
  });
});

describe("loadCertificate", () => {
  const certificate = (members: { isAdmin: boolean }[]) => ({
    number: "BC-2026-001",
    issuedAt: new Date("2026-11-30T00:00:00Z"),
    finalScore: 88,
    recipientName: "Aisyah Putri",
    template: null,
    enrollment: {
      userId: "peserta-1",
      event: {
        id: "ev-1",
        title: "Desain Kantin",
        kkm: 75,
        creatorId: "guru-1",
        creator: { name: "Guru Satu" },
        field: null,
        certificateTemplate: null,
        certificateSigners: [] as {
          name: string;
          title: string | null;
          signatureFile: {
            id: string;
            key: string;
            contentType: string;
            status: string;
          } | null;
        }[],
        certificateTitle: null,
        certificateIssuer: null,
        certificateRole: null,
        _count: { milestones: 2 },
        organization: { id: "org-1", name: "SMK Nusantara", members },
      },
    },
  });
  const pengajarLain = {
    id: "asesor-2",
    role: "GURU",
  } as unknown as CurrentUser;

  it("memperlihatkan sertifikat ke pengajar aktif organisasi yang bukan pembuat acara", async () => {
    mocks.db.certificate.findUnique.mockResolvedValue(
      certificate([{ isAdmin: false }]),
    );

    const data = await loadCertificate("BC-2026-001", pengajarLain);

    expect(data?.number).toBe("BC-2026-001");
    expect(data?.isOwner).toBe(false);
    const arg = mocks.db.certificate.findUnique.mock.calls[0]![0];
    expect(
      arg.include.enrollment.include.event.include.organization.select.members
        .where,
    ).toEqual({ userId: "asesor-2", status: "ACTIVE" });
  });

  it('memakai sebutan "Peserta" bila acara tidak mengaturnya', async () => {
    mocks.db.certificate.findUnique.mockResolvedValue(
      certificate([{ isAdmin: false }]),
    );

    expect((await loadCertificate("BC-2026-001", pengajarLain))?.role).toBe(
      "Peserta",
    );
  });

  it("memakai sebutan penerima yang diatur di acara", async () => {
    const row = certificate([{ isAdmin: false }]);
    mocks.db.certificate.findUnique.mockResolvedValue({
      ...row,
      enrollment: {
        ...row.enrollment,
        event: { ...row.enrollment.event, certificateRole: "Finalis" },
      },
    });

    expect((await loadCertificate("BC-2026-001", pengajarLain))?.role).toBe(
      "Finalis",
    );
  });

  it("memakai nama pembuat acara bila acara belum punya penanda tangan", async () => {
    mocks.db.certificate.findUnique.mockResolvedValue(
      certificate([{ isAdmin: false }]),
    );

    expect(
      (await loadCertificate("BC-2026-001", pengajarLain))?.signers,
    ).toEqual([
      { name: "Guru Satu", title: "Penanggung jawab", signature: null },
    ]);
  });

  it("mengembalikan tiap penanda tangan beserta jabatan dan tanda tangannya", async () => {
    const row = certificate([{ isAdmin: false }]);
    const file = (id: string, status: string) => ({
      id,
      key: `files/${id}.png`,
      contentType: "image/png",
      status,
    });
    mocks.db.certificate.findUnique.mockResolvedValue({
      ...row,
      enrollment: {
        ...row.enrollment,
        event: {
          ...row.enrollment.event,
          certificateSigners: [
            {
              name: "Pak Dekan",
              title: "Dekan",
              signatureFile: file("a", "UPLOADED"),
            },
            {
              name: "Bu Ketua",
              title: null,
              signatureFile: file("b", "PENDING"),
            },
          ],
        },
      },
    });

    expect(
      (await loadCertificate("BC-2026-001", pengajarLain))?.signers,
    ).toEqual([
      {
        name: "Pak Dekan",
        title: "Dekan",
        signature: {
          fileId: "a",
          fileKey: "files/a.png",
          contentType: "image/png",
        },
      },
      { name: "Bu Ketua", title: "Penanggung jawab", signature: null },
    ]);
  });

  it("menolak pengguna yang bukan anggota aktif organisasi acara", async () => {
    mocks.db.certificate.findUnique.mockResolvedValue(certificate([]));

    expect(await loadCertificate("BC-2026-001", pengajarLain)).toBeNull();
  });
});
