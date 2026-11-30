import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { deleteObject } from "@/lib/storage";

/**
 * Hapus baris `File` milik draf yang tidak ada di `keepFileIds` (berkas yang dilepas peserta).
 * Panggil di dalam transaksi sebelum draf diubah atau dihapus, lalu teruskan key yang
 * dikembalikan ke `purgeStoredObjects` setelah transaksi berhasil.
 */
export async function deleteReleasedDraftFiles(
  tx: Prisma.TransactionClient,
  draftId: string,
  keepFileIds: string[],
): Promise<string[]> {
  const released = await tx.submissionDraftFile.findMany({
    where: { draftId, fileId: { notIn: keepFileIds } },
    select: { file: { select: { id: true, key: true } } },
  });
  if (released.length === 0) return [];
  // Baris `submission_draft_files` ikut terhapus lewat cascade.
  await tx.file.deleteMany({
    where: { id: { in: released.map((r) => r.file.id) } },
  });
  return released.map((r) => r.file.key);
}

/** Hapus objek storage setelah barisnya terhapus; kegagalan storage tidak membatalkan aksi. */
export async function purgeStoredObjects(keys: string[]) {
  await Promise.allSettled(keys.map((key) => deleteObject(key)));
}
