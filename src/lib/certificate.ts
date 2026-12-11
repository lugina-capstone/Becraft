import "server-only";

import {
  DEFAULT_CERTIFICATE_ROLE,
  DEFAULT_CERTIFICATE_SIGNER_TITLE,
  MAX_CERTIFICATE_SIGNERS,
  parseCertificateLayoutConfig,
} from "@/lib/certificate-layout";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/session";
import { getObjectInfo } from "@/lib/storage";

const TEMPLATE_SELECT = {
  layout: true,
  layoutConfig: true,
  file: {
    select: {
      id: true,
      key: true,
      contentType: true,
      status: true,
    },
  },
} as const;

/** Sertifikat beserta data cetak; null jika tidak ada atau pengguna tidak berhak melihat. */
export async function loadCertificate(number: string, user: CurrentUser) {
  const certificate = await db.certificate.findUnique({
    where: { number },
    include: {
      template: { select: TEMPLATE_SELECT },
      enrollment: {
        include: {
          user: { select: { id: true, name: true } },
          event: {
            include: {
              field: { select: { name: true } },
              creator: { select: { name: true } },
              certificateTemplate: { select: TEMPLATE_SELECT },
              certificateSigners: {
                orderBy: { position: "asc" },
                take: MAX_CERTIFICATE_SIGNERS,
                select: {
                  name: true,
                  title: true,
                  signatureFile: {
                    select: {
                      id: true,
                      key: true,
                      contentType: true,
                      status: true,
                    },
                  },
                },
              },
              _count: { select: { milestones: true } },
              organization: {
                select: {
                  id: true,
                  name: true,
                  members: {
                    where: { userId: user.id, status: "ACTIVE" },
                    select: { isAdmin: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!certificate) return null;
  const { enrollment } = certificate;
  const { event } = enrollment;
  const canView =
    enrollment.userId === user.id ||
    user.role === "ADMINISTRATOR" ||
    // Di organisasi: semua pengajar aktif (`members` sudah disaring ke user ini).
    event.organization.members.length > 0;
  if (!canView) return null;

  const tpl = certificate.template ?? event.certificateTemplate;
  const customTemplate =
    tpl?.layout === "custom" && tpl.file && tpl.file.status === "UPLOADED"
      ? {
          fileId: tpl.file.id,
          fileKey: tpl.file.key,
          contentType: tpl.file.contentType,
          layoutConfig: parseCertificateLayoutConfig(tpl.layoutConfig),
        }
      : null;

  const signers = event.certificateSigners.map((signer) => ({
    name: signer.name,
    title: signer.title ?? DEFAULT_CERTIFICATE_SIGNER_TITLE,
    /** Gambar tanda tangan, bila diunggah di acara. */
    signature:
      signer.signatureFile?.status === "UPLOADED"
        ? {
            fileId: signer.signatureFile.id,
            fileKey: signer.signatureFile.key,
            contentType: signer.signatureFile.contentType,
          }
        : null,
  }));
  if (signers.length === 0) {
    signers.push({
      name: event.creator?.name ?? "Penyelenggara",
      title: DEFAULT_CERTIFICATE_SIGNER_TITLE,
      signature: null,
    });
  }

  return {
    number: certificate.number,
    issuedAt: certificate.issuedAt,
    finalScore: certificate.finalScore,
    recipient: certificate.recipientName,
    isOwner: enrollment.userId === user.id,
    eventId: event.id,
    eventTitle: event.title,
    kkm: event.kkm,
    milestoneCount: event._count.milestones,
    title:
      event.certificateTitle ??
      `Kompetensi ${event.field?.name ?? "Pembelajaran Berbasis Proyek"}`,
    issuer: event.certificateIssuer ?? event.organization.name,
    /** 1–3 penanda tangan, urut dari kiri ke kanan. */
    signers,
    role: event.certificateRole ?? DEFAULT_CERTIFICATE_ROLE,
    /** Kunci tampilan bawaan ("classic", "telkom", dst.); diabaikan bila templat kustom dipakai. */
    layout: tpl?.layout ?? "classic",
    customTemplate,
  };
}

export type CertificateData = NonNullable<
  Awaited<ReturnType<typeof loadCertificate>>
>;

/**
 * Templat kustom untuk pratinjau di halaman, atau `null` jika berkasnya tidak ada di storage.
 * Dengan `null`, pratinjau memakai tampilan bawaan, sama seperti fallback PDF.
 */
export async function previewCustomTemplate(data: CertificateData) {
  const custom = data.customTemplate;
  if (!custom) return null;
  const info = await getObjectInfo(custom.fileKey).catch(() => null);
  if (!info) return null;
  return {
    fileId: custom.fileId,
    contentType: custom.contentType,
    layoutConfig: custom.layoutConfig,
  };
}
