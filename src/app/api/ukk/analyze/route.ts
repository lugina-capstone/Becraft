import { NextResponse } from "next/server";

import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function POST(request: Request) {
  let bodyText: string;
  try {
    const json = (await request.json()) as unknown;
    bodyText = JSON.stringify(json);
  } catch {
    return NextResponse.json(
      { detail: "Payload JSON tidak valid." },
      { status: 400 },
    );
  }

  return proxyAnalyticsJson("/api/ukk/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: bodyText,
  });
}
