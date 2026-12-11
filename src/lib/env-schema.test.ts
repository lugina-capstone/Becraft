import { describe, expect, it } from "vitest";

import { envSchema } from "@/lib/env-schema";

const local = {
  NODE_ENV: "production",
  DATABASE_URL:
    "postgresql://bojong:bojong@localhost:5432/bojong_united?schema=public",
  BETTER_AUTH_SECRET: "dev-only-secret-ganti-di-production-0000",
  BETTER_AUTH_URL: "http://localhost:3000",
  S3_ENDPOINT: "http://localhost:8333",
  S3_REGION: "us-east-1",
  S3_BUCKET: "bojong-united",
  S3_ACCESS_KEY_ID: "bojong",
  S3_SECRET_ACCESS_KEY: "bojong-local-secret",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
  EMAIL_FROM: "Becraft <no-reply@becraft.test>",
  DEMO_PASSWORD: "demo-password",
};

const production = {
  ...local,
  DATABASE_URL:
    "postgresql://becraft_user:rahasia-kuat@localhost:5432/becraft_db?schema=public",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "https://becraft.esalab.tech",
  S3_SECRET_ACCESS_KEY: "kunci-r2",
  DEMO_PASSWORD: "",
};

function failedPaths(input: Record<string, string>) {
  const result = envSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
}

describe("envSchema", () => {
  it("menerima nilai contoh untuk build lokal dan CI", () => {
    expect(failedPaths(local)).toEqual([]);
  });

  it("menerima konfigurasi production yang lengkap", () => {
    expect(failedPaths(production)).toEqual([]);
    expect(envSchema.parse(production).TRUSTED_PROXY_COUNT).toBe(1);
  });

  it("menolak nilai contoh di origin production", () => {
    expect(
      failedPaths({ ...local, BETTER_AUTH_URL: "https://becraft.esalab.tech" }),
    ).toEqual([
      "BETTER_AUTH_SECRET",
      "DATABASE_URL",
      "S3_SECRET_ACCESS_KEY",
      "DEMO_PASSWORD",
    ]);
  });

  it("menolak origin production tanpa HTTPS", () => {
    expect(
      failedPaths({
        ...production,
        BETTER_AUTH_URL: "http://becraft.esalab.tech",
      }),
    ).toEqual(["BETTER_AUTH_URL"]);
  });

  it("tidak menerapkan aturan production di development", () => {
    expect(
      failedPaths({
        ...local,
        NODE_ENV: "development",
        BETTER_AUTH_URL: "http://192.168.1.10:3000",
        BETTER_AUTH_SECRET: "x".repeat(32),
      }),
    ).toEqual([]);
  });

  it("mewajibkan kunci Turnstile berpasangan", () => {
    expect(failedPaths({ ...production, TURNSTILE_SECRET_KEY: "s" })).toEqual([
      "TURNSTILE_SECRET_KEY",
    ]);
    expect(
      failedPaths({
        ...production,
        TURNSTILE_SECRET_KEY: "s",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "k",
      }),
    ).toEqual([]);
  });
});
