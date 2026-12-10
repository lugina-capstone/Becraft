import { NextResponse } from "next/server";

import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function POST(request: Request) {
  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return NextResponse.json(
      { detail: "Payload harus berupa multipart/form-data." },
      { status: 400 },
    );
  }

  return proxyAnalyticsJson("/api/technostress/analyze", {
    method: "POST",
    body: incoming,
  });
}
