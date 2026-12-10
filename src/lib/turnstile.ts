import "server-only";

import { clientIp } from "@/lib/auth-rate-limit";
import { env } from "@/lib/env";
import { checkHuman } from "@/lib/human-check";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Token ditolak bila Cloudflare tidak terjangkau: lebih baik pengguna mengulang daripada bot lolos. */
async function verifyToken(token: string) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = await clientIp();
  if (ip !== "unknown") body.set("remoteip", ip);
  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const result = (await response.json()) as { success?: boolean };
    return response.ok && result.success === true;
  } catch (error) {
    console.error("Verifikasi Turnstile gagal:", error);
    return false;
  }
}

/** Honeypot dan Turnstile untuk form publik. Mengembalikan pesan error atau null. */
export function verifyHuman(input: unknown) {
  return checkHuman(input, env.TURNSTILE_SECRET_KEY ? verifyToken : null);
}
