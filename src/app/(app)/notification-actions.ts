"use server";

import { refresh } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

/** Tandai notifikasi milik user sebagai dibaca; tanpa `ids` berarti semua. */
export async function markNotificationsReadAction(ids?: string[]) {
  const user = await requireUser();
  await db.notification.updateMany({
    where: {
      userId: user.id,
      readAt: null,
      ...(ids ? { id: { in: ids } } : {}),
    },
    data: { readAt: new Date() },
  });
  refresh();
}

/** Seperti di atas untuk satu notifikasi, tanpa memuat ulang halaman yang sedang tampil. */
export async function markNotificationSeenAction(id: string) {
  const user = await requireUser();
  await db.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
}
