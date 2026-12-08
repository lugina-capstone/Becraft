import { NextResponse } from "next/server";

import { hasPermission } from "@/lib/rbac";
import { getCurrentUser } from "@/lib/session";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { detail: "Unauthorized. Silakan login terlebih dahulu." },
      { status: 401 },
    );
  }
  if (!hasPermission(user, "assessment:manage")) {
    return NextResponse.json(
      { detail: "Forbidden. Anda tidak memiliki akses ke halaman ini." },
      { status: 403 },
    );
  }

  const { searchParams, origin } = new URL(request.url);
  const eventId = searchParams.get("eventId")?.trim();
  const assignmentId = searchParams.get("assignmentId")?.trim();
  const apiKey =
    process.env.COMMIT_UI_UX_API_KEY?.trim() ||
    request.headers.get("x-ui-ux-api-key")?.trim();

  if (!eventId || !apiKey) {
    return NextResponse.json(
      {
        source: "dummy",
        message:
          "Menampilkan data dummy (eventId atau COMMIT_UI_UX_API_KEY belum dikonfigurasi).",
      },
      { status: 200 },
    );
  }

  const summaryParams = new URLSearchParams({ eventId, limit: "100" });
  const rubricParams = new URLSearchParams({ eventId, limit: "100" });
  if (assignmentId) {
    summaryParams.set("assignmentId", assignmentId);
    rubricParams.set("assignmentId", assignmentId);
  }

  try {
    const [summaryRes, rubricRes] = await Promise.all([
      fetch(`${origin}/api/v1/assessments/ui-ux?${summaryParams.toString()}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        cache: "no-store",
      }),
      fetch(
        `${origin}/api/v1/assessments/ui-ux/rubric?${rubricParams.toString()}`,
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          cache: "no-store",
        },
      ),
    ]);

    if (!summaryRes.ok || !rubricRes.ok) {
      const failedRes = !summaryRes.ok ? summaryRes : rubricRes;
      let detail = `Endpoint UI/UX merespons status ${failedRes.status}.`;
      try {
        const err = (await failedRes.json()) as {
          message?: string;
          detail?: string;
        };
        detail = err.message || err.detail || detail;
      } catch {
        // Abaikan jika body bukan JSON.
      }
      return NextResponse.json(
        { source: "dummy", message: detail },
        { status: failedRes.status },
      );
    }

    const summaryJson = (await summaryRes.json()) as unknown;
    const rubricJson = (await rubricRes.json()) as unknown;

    return NextResponse.json({
      source: "api",
      summary: summaryJson,
      rubric: rubricJson,
    });
  } catch {
    return NextResponse.json(
      { detail: "Gagal menghubungi endpoint /api/v1/assessments/ui-ux." },
      { status: 502 },
    );
  }
}
