import { z } from "zod";

// String kosong di .env dianggap tidak diisi.
const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

// Secret contoh dari .env.example diketahui publik; siapa pun bisa memalsukan token verifikasi email dengannya.
const EXAMPLE_AUTH_SECRET = "dev-only-secret-ganti-di-production-0000";

// URL yang tidak valid dilaporkan oleh validasi BETTER_AUTH_URL sendiri.
const isLocalUrl = (url: string) => {
  const hostname = URL.parse(url)?.hostname;
  return !hostname || ["localhost", "127.0.0.1"].includes(hostname);
};

const fields = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive(),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  EMAIL_FROM: z.string().min(1),
  ANALYTICS_API_URL: z.url().default("http://localhost:8000"),
  ANALYTICS_JWT_SECRET: optional,
  DEMO_PASSWORD: optional,
  /** Jumlah reverse proxy tepercaya di depan aplikasi (Caddy = 1; Cloudflare + Caddy = 2). */
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(1).default(1),
  TURNSTILE_SECRET_KEY: optional,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional,
});

type Fields = z.infer<typeof fields>;

// Nilai dari .env.example yang diketahui publik dan tidak boleh sampai ke production.
const EXAMPLE_DATABASE_PASSWORD = "bojong";
const EXAMPLE_S3_SECRET = "bojong-local-secret";

/** Aturan untuk deployment sungguhan: NODE_ENV production dengan origin non-lokal. */
const productionRules: {
  path: keyof Fields;
  error: string;
  ok: (env: Fields) => boolean;
}[] = [
  {
    path: "BETTER_AUTH_URL",
    error: "Production wajib memakai https://",
    ok: (env) => env.BETTER_AUTH_URL.startsWith("https://"),
  },
  {
    path: "DATABASE_URL",
    error: "Masih memakai password database contoh",
    ok: (env) =>
      URL.parse(env.DATABASE_URL)?.password !== EXAMPLE_DATABASE_PASSWORD,
  },
  {
    path: "S3_SECRET_ACCESS_KEY",
    error: "Masih memakai kunci storage contoh",
    ok: (env) => env.S3_SECRET_ACCESS_KEY !== EXAMPLE_S3_SECRET,
  },
  {
    path: "DEMO_PASSWORD",
    error: "Wajib kosong di production agar akun demo tidak dibuat",
    ok: (env) => !env.DEMO_PASSWORD,
  },
];

export const envSchema = fields
  .refine(
    (env) =>
      env.BETTER_AUTH_SECRET !== EXAMPLE_AUTH_SECRET ||
      isLocalUrl(env.BETTER_AUTH_URL),
    {
      path: ["BETTER_AUTH_SECRET"],
      error:
        "Masih memakai secret contoh. Buat secret baru dengan `openssl rand -base64 32`",
    },
  )
  .refine(
    (env) =>
      Boolean(env.TURNSTILE_SECRET_KEY) ===
      Boolean(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
    {
      path: ["TURNSTILE_SECRET_KEY"],
      error:
        "TURNSTILE_SECRET_KEY dan NEXT_PUBLIC_TURNSTILE_SITE_KEY harus diisi berpasangan",
    },
  )
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== "production" || isLocalUrl(env.BETTER_AUTH_URL))
      return;
    for (const rule of productionRules) {
      if (!rule.ok(env))
        ctx.addIssue({
          code: "custom",
          path: [rule.path],
          message: rule.error,
        });
    }
  });
