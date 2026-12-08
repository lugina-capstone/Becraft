import "server-only";

import { SignJWT } from "jose";
import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { hasPermission } from "@/lib/rbac";
import { getCurrentUser } from "@/lib/session";

const ANALYTICS_BASE_URL = env.ANALYTICS_API_URL.replace(/\/+$/, "");

type AuthHeaderResult =
  { ok: true; token: string } | { ok: false; response: NextResponse };

/**
 * Memvalidasi sesi Better Auth dan menandatangani JWT HS256 untuk backend Python FastAPI.
 * Mengembalikan 401 jika belum login atau 403 jika tidak memiliki izin pengajar/admin.
 */
export async function createAnalyticsAuthToken(): Promise<AuthHeaderResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { detail: "Unauthorized. Silakan login terlebih dahulu." },
        { status: 401 },
      ),
    };
  }

  if (!hasPermission(user, "assessment:manage")) {
    return {
      ok: false,
      response: NextResponse.json(
        { detail: "Forbidden. Anda tidak memiliki akses ke layanan analitik." },
        { status: 403 },
      ),
    };
  }

  const secret = env.ANALYTICS_JWT_SECRET;
  if (!secret) {
    return {
      ok: false,
      response: NextResponse.json(
        { detail: "ANALYTICS_JWT_SECRET belum dikonfigurasi di server." },
        { status: 500 },
      ),
    };
  }

  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
    isAdministrator: user.isAdministrator,
    isOrganizationAdmin: user.isOrganizationAdmin,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(new TextEncoder().encode(secret));

  return { ok: true, token };
}

/**
 * Meneruskan request ke backend Python FastAPI dengan header Authorization Bearer JWT
 * dan mengembalikan respons JSON (beserta status HTTP aslinya).
 */
export async function proxyAnalyticsJson(
  path: string,
  init?: RequestInit,
): Promise<NextResponse> {
  const authResult = await createAnalyticsAuthToken();
  if (!authResult.ok) return authResult.response;

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${authResult.token}`);

  try {
    const upstream = await fetch(`${ANALYTICS_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });

    const text = await upstream.text();
    try {
      const json = JSON.parse(text) as unknown;
      return NextResponse.json(json, { status: upstream.status });
    } catch {
      return NextResponse.json(
        { detail: text || "Respons layanan analitik tidak valid." },
        { status: upstream.status },
      );
    }
  } catch {
    return NextResponse.json(
      { detail: "Gagal menghubungi layanan analitik Python." },
      { status: 502 },
    );
  }
}

export { ANALYTICS_BASE_URL };
