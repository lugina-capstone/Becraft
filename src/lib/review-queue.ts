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
  // Jika peserta melewati batas revisi lebih dari satu kali pada milestone yang sama,
  // cek versi terbaru saja agar versi lama tidak ikut membatalkan versi terakhirnya.
  const latestOverdue = new Map<
    string,
    { milestoneId: string; userId: string; version: number }
  >();
  for (const s of overdue) {
    const key = `${s.milestoneId}:${s.userId}`;
    const prev = latestOverdue.get(key);
    if (!prev || s.version > prev.version) latestOverdue.set(key, s);
  }
  const candidates = [...latestOverdue.values()];
  const newer = await db.submission.findMany({
    where: {
      OR: candidates.map((s) => ({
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
    candidates.filter((s) => !superseded.has(`${s.milestoneId}:${s.userId}`))
      .length
  );
}
