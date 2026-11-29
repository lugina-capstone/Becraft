import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/**
 * Jumlah pengumpulan yang menunggu penilai: berstatus SUBMITTED, atau revisi yang batas
 * kirim ulangnya sudah lewat. Versi lama tetap berstatus REVISION_REQUESTED setelah peserta
 * mengirim versi baru, jadi revisi hanya dihitung bila masih versi terbaru peserta di milestone itu.
 */
export async function countPendingReview(
  event: Prisma.EventWhereInput,
  now = new Date(),
) {
  const [submitted, overdue] = await Promise.all([
    db.submission.count({
      where: { status: "SUBMITTED", milestone: { event } },
    }),
    db.submission.findMany({
      where: {
        status: "REVISION_REQUESTED",
        revisionRequest: { dueAt: { lt: now } },
        milestone: { event },
      },
      select: { milestoneId: true, userId: true, version: true },
    }),
  ]);
  if (overdue.length === 0) return submitted;
  const newer = await db.submission.findMany({
    where: {
      OR: overdue.map((s) => ({
        milestoneId: s.milestoneId,
        userId: s.userId,
        version: { gt: s.version },
      })),
    },
    distinct: ["milestoneId", "userId"],
    select: { milestoneId: true, userId: true },
  });
  const superseded = new Set(newer.map((s) => `${s.milestoneId}:${s.userId}`));
  return (
    submitted +
    overdue.filter((s) => !superseded.has(`${s.milestoneId}:${s.userId}`))
      .length
  );
}
