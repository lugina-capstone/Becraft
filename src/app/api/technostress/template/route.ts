import { NextResponse } from "next/server";

import {
  ANALYTICS_BASE_URL,
  createAnalyticsAuthToken,
} from "@/lib/analytics-bff";

export async function GET() {
  const authResult = await createAnalyticsAuthToken();
  if (!authResult.ok) return authResult.response;

  try {
    const upstream = await fetch(
      `${ANALYTICS_BASE_URL}/api/technostress/template`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authResult.token}`,
        },
        cache: "no-store",
      },
    );

    if (!upstream.ok) {
      return NextResponse.json(
        { detail: "Gagal mengunduh template Excel Technostress." },
        { status: upstream.status },
      );
    }

    const headers = new Headers();
    headers.set(
      "Content-Type",
      upstream.headers.get("Content-Type") ??
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    headers.set(
      "Content-Disposition",
      upstream.headers.get("Content-Disposition") ??
        'attachment; filename="template_technostress.xlsx"',
    );

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return NextResponse.json(
      { detail: "Gagal menghubungi layanan analitik Python." },
      { status: 502 },
    );
  }
}
