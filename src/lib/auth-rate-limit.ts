import "server-only";

import { headers } from "next/headers";

import { getRateLimitState, getWindowStart } from "@/lib/api/rate-limit";
import { clientIpFrom } from "@/lib/client-ip";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

/** Batas percobaan per alamat IP per menit untuk aksi akses akun yang bisa dipanggil tanpa login. */
export const AUTH_RATE_LIMITS = {
  signIn: 10,
  /** Per pasangan IP dan email, agar satu alamat tidak bisa terus menebak sandi satu akun. */
  signInEmail: 5,
  signUp: 5,
  verifyOtp: 10,
  resendOtp: 5,
  forgotPassword: 5,
  resetPassword: 5,
  organizationCode: 20,
} as const;

export type AuthRateLimitAction = keyof typeof AUTH_RATE_LIMITS;

export async function clientIp() {
  const list = await headers();
  return clientIpFrom(
    list.get("x-forwarded-for"),
    list.get("x-real-ip"),
    env.TRUSTED_PROXY_COUNT,
  );
}

/** Hitung satu kejadian untuk `key` secara atomik di jendela menit ini. */
export async function countRateLimitHit(key: string, limit: number) {
  const now = new Date();
  const windowStart = getWindowStart(now);
  const [row] = await db.$queryRaw<[{ count: number }]>`
    INSERT INTO "auth_rate_limits" ("key", "windowStart", "count")
    VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key", "windowStart")
    DO UPDATE SET "count" = "auth_rate_limits"."count" + 1
    RETURNING "count"`;
  if (row.count === 1) {
    await db.authRateLimit.deleteMany({
      where: { windowStart: { lt: windowStart } },
    });
  }
  return getRateLimitState(row.count, limit, windowStart, now);
}

/**
 * Hitung satu percobaan per alamat IP. Dengan `subject` (mis. email), batas berlaku per pasangan
 * IP dan subjek. Mengembalikan pesan error jika batas terlampaui, selain itu null.
 */
export async function limitAuthAction(
  action: AuthRateLimitAction,
  subject?: string,
) {
  const ip = await clientIp();
  const state = await countRateLimitHit(
    subject ? `${action}:${ip}:${subject}` : `${action}:${ip}`,
    AUTH_RATE_LIMITS[action],
  );
  return state.allowed
    ? null
    : `Terlalu banyak percobaan. Coba lagi dalam ${state.retryAfterSeconds} detik.`;
}
