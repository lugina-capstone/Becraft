import "server-only";

import { envSchema } from "@/lib/env-schema";

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(
    `Environment variable tidak valid. Bandingkan .env dengan .env.example:\n${issues}`,
  );
}

export const env = parsed.data;
