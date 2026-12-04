import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/** Akun Google baru yang belum melengkapi data dan belum dipakai untuk apa pun. */
export const NEW_GOOGLE_ACCOUNT = {
  profileCompletedAt: null,
  isAdministrator: false,
  membership: null,
  accounts: { none: { providerId: "credential" } },
  enrollments: { none: {} },
  materialEnrollments: { none: {} },
  trainerRequests: { none: {} },
} satisfies Prisma.UserWhereInput;

/** Hanya akun Google baru yang boleh memilih jalur organisasi; akun Peserta yang sudah jadi tidak. */
export async function isNewGoogleAccount(userId: string) {
  const count = await db.user.count({
    where: { id: userId, ...NEW_GOOGLE_ACCOUNT },
  });
  return count > 0;
}
