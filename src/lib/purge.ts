import "server-only";

import { db } from "@/lib/db";
import { deleteObject } from "@/lib/storage";

type StoredFile = { id: string; key: string };

/** Hapus objek dari storage; kegagalan hanya dicatat karena baris datanya sudah terhapus. */
async function deleteObjects(files: StoredFile[]) {
  await Promise.all(
    files.map((file) =>
      deleteObject(file.key).catch((error: unknown) => {
        console.error(
          `Objek ${file.id} gagal dihapus dari storage.`,
          error instanceof Error
            ? `${error.name}: ${error.message}`
            : "unknown",
        );
      }),
    ),
  );
}

/** Berkas yang tidak lagi dirujuk data mana pun. */
const UNREFERENCED = {
  userAvatar: null,
  organizationLogo: null,
  milestoneAttachment: null,
  submission: null,
  submissionAttachment: null,
  submissionDraftFile: null,
  materialSection: null,
  certificateTemplate: null,
  eventSignature: null,
};

/**
 * Hapus baris berkas milik data yang baru dihapus, kecuali yang masih dirujuk data lain.
 * Mengembalikan berkas yang barisnya benar-benar terhapus agar objeknya ikut dibuang dari storage.
 */
async function deleteUnreferencedFiles(
  tx: Pick<typeof db, "file">,
  files: StoredFile[],
) {
  const unused = await tx.file.findMany({
    where: { id: { in: files.map((f) => f.id) }, ...UNREFERENCED },
    select: { id: true, key: true },
  });
  const ids = unused.map((f) => f.id);
  await tx.file.deleteMany({ where: { id: { in: ids }, ...UNREFERENCED } });
  // Baris yang batal terhapus (mis. baru saja dirujuk data lain) tetap menyimpan objeknya.
  const kept = new Set(
    (
      await tx.file.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      })
    ).map((f) => f.id),
  );
  return unused.filter((f) => !kept.has(f.id));
}

/** Jumlah data yang ikut hilang bila acara dihapus permanen. */
export async function eventPurgeSummary(eventId: string) {
  const [participants, teams, submissions, grades, certificates] =
    await Promise.all([
      db.enrollment.count({ where: { eventId } }),
      db.team.count({ where: { eventId } }),
      db.submission.count({ where: { milestone: { eventId } } }),
      db.grade.count({ where: { submission: { milestone: { eventId } } } }),
      db.certificate.count({ where: { enrollment: { eventId } } }),
    ]);
  return { participants, teams, submissions, grades, certificates };
}

/**
 * Hapus permanen acara terbit milik organisasi beserta peserta, tim, pengumpulan, nilai, survei,
 * sertifikat, dan berkasnya. Mengembalikan null bila acara tidak ditemukan di organisasi itu.
 */
export async function purgeEvent(input: {
  organizationId: string;
  eventId: string;
  /** Judul yang dikonfirmasi admin; perubahan judul setelah konfirmasi membatalkan penghapusan. */
  title: string;
  actorId: string;
}) {
  const { organizationId, title, actorId } = input;
  const target = {
    id: input.eventId,
    organizationId,
    title,
    status: { not: "DRAFT" as const },
  };
  const event = await db.event.findFirst({
    where: target,
    select: {
      id: true,
      title: true,
      creatorId: true,
      certificateSignatureFileId: true,
      certificateTemplateId: true,
    },
  });
  if (!event) return null;
  const eventId = event.id;
  const summary = await eventPurgeSummary(eventId);
  const files = await db.file.findMany({
    where: {
      OR: [
        { eventSignature: { id: eventId } },
        { milestoneAttachment: { milestone: { eventId } } },
        { submission: { milestone: { eventId } } },
        { submissionAttachment: { submission: { milestone: { eventId } } } },
        { submissionDraftFile: { draft: { milestone: { eventId } } } },
      ],
    },
    select: { id: true, key: true },
  });
  // Templat unggahan hanya ikut dihapus bila tidak dipakai acara lain.
  const customTemplate = event.certificateTemplateId
    ? await db.certificateTemplate.findFirst({
        where: {
          id: event.certificateTemplateId,
          layout: "custom",
          events: { every: { id: eventId } },
        },
        select: { id: true, file: { select: { id: true, key: true } } },
      })
    : null;
  if (customTemplate?.file) files.push(customTemplate.file);

  const deleted = await db.$transaction(async (tx) => {
    const { count } = await tx.event.deleteMany({
      where: { ...target, id: eventId },
    });
    if (count === 0) return null;
    if (customTemplate) {
      await tx.certificateTemplate.deleteMany({
        where: { id: customTemplate.id, events: { none: {} } },
      });
    }
    const removed = await deleteUnreferencedFiles(tx, files);
    await tx.auditLog.create({
      data: {
        actorId,
        action: "event.purged",
        targetType: "event",
        targetId: eventId,
        metadata: {
          organizationId,
          title: event.title,
          creatorId: event.creatorId,
          ...summary,
          files: removed.length,
        },
      },
    });
    return removed;
  });
  if (!deleted) return null;
  await deleteObjects(deleted);
  return { title: event.title, ...summary };
}

/** Jumlah data yang ikut hilang bila materi dihapus permanen. */
export async function materialPurgeSummary(materialId: string) {
  const [participants, completed, events] = await Promise.all([
    db.materialEnrollment.count({ where: { materialId } }),
    db.materialEnrollment.count({
      where: { materialId, completedAt: { not: null } },
    }),
    db.eventMaterial.count({ where: { materialId } }),
  ]);
  return { participants, completed, events };
}

/**
 * Hapus permanen materi terbit milik organisasi beserta progres belajar peserta dan berkasnya.
 * Mengembalikan null bila materi tidak ditemukan di organisasi itu.
 */
export async function purgeMaterial(input: {
  organizationId: string;
  materialId: string;
  /** Judul yang dikonfirmasi admin; perubahan judul setelah konfirmasi membatalkan penghapusan. */
  title: string;
  actorId: string;
}) {
  const { organizationId, title, actorId } = input;
  const target = {
    id: input.materialId,
    organizationId,
    title,
    status: { not: "DRAFT" as const },
  };
  const material = await db.material.findFirst({
    where: target,
    select: { id: true, title: true, trainerId: true },
  });
  if (!material) return null;
  const materialId = material.id;
  const summary = await materialPurgeSummary(materialId);
  const files = await db.file.findMany({
    where: { materialSection: { materialId } },
    select: { id: true, key: true },
  });
  const deleted = await db.$transaction(async (tx) => {
    const { count } = await tx.material.deleteMany({
      where: { ...target, id: materialId },
    });
    if (count === 0) return null;
    const removed = await deleteUnreferencedFiles(tx, files);
    await tx.auditLog.create({
      data: {
        actorId,
        action: "material.purged",
        targetType: "material",
        targetId: materialId,
        metadata: {
          organizationId,
          title: material.title,
          trainerId: material.trainerId,
          ...summary,
          files: removed.length,
        },
      },
    });
    return removed;
  });
  if (!deleted) return null;
  await deleteObjects(deleted);
  return { title: material.title, ...summary };
}
