import { apiError } from "@/lib/api/response";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { createDownloadUrl, createPreviewUrl } from "@/lib/storage";

/**
 * Download: redirect ke URL storage sementara. `?pratinjau=1` menampilkan PDF di browser; tipe lain tetap diunduh.
 * Boleh dibaca: pemilik, Administrator, peserta acara (lampiran milestone),
 * anggota aktif organisasi penyelenggara (lampiran dan karya peserta),
 * peserta materi dan anggota organisasi materi (berkas bagian materi),
 * serta peserta acara dan anggota organisasi penyelenggara (tanda tangan sertifikat).
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/files/[id]">,
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  }

  const { id } = await ctx.params;
  const file = await db.file.findUnique({ where: { id } });
  if (!file || file.status !== "UPLOADED")
    return apiError(404, "not_found", "File tidak ditemukan");
  const isOrgMember = {
    organization: {
      members: { some: { userId: user.id, status: "ACTIVE" as const } },
    },
  };
  // Kiriman peserta hanya untuk pembuat acara (anggota aktif) dan Admin Organisasi.
  const isEventGrader = {
    OR: [
      { creatorId: user.id, ...isOrgMember },
      {
        organization: {
          members: {
            some: {
              userId: user.id,
              status: "ACTIVE" as const,
              isAdmin: true,
            },
          },
        },
      },
    ],
  };
  const canRead =
    file.ownerId === user.id ||
    user.role === "ADMINISTRATOR" ||
    (await db.milestoneAttachment.count({
      where: {
        fileId: id,
        milestone: {
          event: {
            OR: [{ enrollments: { some: { userId: user.id } } }, isOrgMember],
          },
        },
      },
    })) > 0 ||
    (await db.submission.count({
      where: { fileId: id, milestone: { event: isEventGrader } },
    })) > 0 ||
    (await db.submissionFile.count({
      where: {
        fileId: id,
        submission: { milestone: { event: isEventGrader } },
      },
    })) > 0 ||
    (await db.user.count({
      where: { avatarFileId: id, status: "ACTIVE" },
    })) > 0 ||
    (await db.materialSection.count({
      where: {
        fileId: id,
        material: {
          OR: [{ enrollments: { some: { userId: user.id } } }, isOrgMember],
        },
      },
    })) > 0 ||
    (await db.certificateTemplate.count({
      where: {
        fileId: id,
        OR: [
          isOrgMember,
          { events: { some: { enrollments: { some: { userId: user.id } } } } },
          { certificates: { some: { enrollment: { userId: user.id } } } },
        ],
      },
    })) > 0 ||
    // Tanda tangan sertifikat: anggota organisasi penyelenggara dan peserta acaranya.
    (await db.event.count({
      where: {
        certificateSignatureFileId: id,
        OR: [isOrgMember, { enrollments: { some: { userId: user.id } } }],
      },
    })) > 0;
  if (!canRead) return apiError(404, "not_found", "File tidak ditemukan");

  const preview = new URL(request.url).searchParams.get("pratinjau") === "1";
  return Response.redirect(
    await (preview ? createPreviewUrl(file) : createDownloadUrl(file)),
    302,
  );
}
