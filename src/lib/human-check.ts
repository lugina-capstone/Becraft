import { z } from "zod";

/** Kolom jebakan: tersembunyi dari manusia, tapi bot pengisi form cenderung mengisinya. */
export const HONEYPOT_FIELD = "website";

export const humanCheckSchema = z.object({
  [HONEYPOT_FIELD]: z.string().max(200).default(""),
  token: z.string().max(4096).optional(),
});

export type HumanCheckInput = z.input<typeof humanCheckSchema>;

export const HUMAN_CHECK_REJECTED =
  "Permintaan tidak dapat diproses. Muat ulang halaman lalu coba lagi.";
export const HUMAN_CHECK_REQUIRED =
  "Selesaikan verifikasi keamanan terlebih dahulu.";
export const HUMAN_CHECK_FAILED = "Verifikasi keamanan gagal. Coba lagi.";

/**
 * Periksa honeypot lalu token Turnstile. `verifyToken` null berarti Turnstile tidak dikonfigurasi
 * (development dan CI), sehingga hanya honeypot yang berlaku. Mengembalikan pesan error atau null.
 */
export async function checkHuman(
  input: unknown,
  verifyToken: ((token: string) => Promise<boolean>) | null,
) {
  const parsed = humanCheckSchema.safeParse(input ?? {});
  if (!parsed.success || parsed.data[HONEYPOT_FIELD] !== "")
    return HUMAN_CHECK_REJECTED;
  if (!verifyToken) return null;
  if (!parsed.data.token) return HUMAN_CHECK_REQUIRED;
  return (await verifyToken(parsed.data.token)) ? null : HUMAN_CHECK_FAILED;
}
