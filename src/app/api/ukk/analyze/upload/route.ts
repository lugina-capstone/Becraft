import { NextResponse } from "next/server";

import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { detail: "Payload FormData tidak valid." },
      { status: 400 },
    );
  }

  return proxyAnalyticsJson("/api/ukk/analyze/upload", {
    method: "POST",
    body: formData,
  });
}
