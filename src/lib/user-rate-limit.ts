import "server-only";

import { apiError } from "@/lib/api/response";
import { countRateLimitHit } from "@/lib/auth-rate-limit";

/** Batas per pengguna per menit untuk aksi yang membebani storage atau CPU server. */
export const USER_RATE_LIMITS = {
  upload: 30,
  download: 20,
} as const;

/** Mengembalikan respons 429 jika pengguna melewati batas, selain itu null. */
export async function limitUserAction(
  action: keyof typeof USER_RATE_LIMITS,
  userId: string,
) {
  const state = await countRateLimitHit(
    `${action}:user:${userId}`,
    USER_RATE_LIMITS[action],
  );
  if (state.allowed) return null;
  return apiError(
    429,
    "rate_limited",
    `Terlalu banyak permintaan. Coba lagi dalam ${state.retryAfterSeconds} detik.`,
    { headers: { "Retry-After": String(state.retryAfterSeconds) } },
  );
}
