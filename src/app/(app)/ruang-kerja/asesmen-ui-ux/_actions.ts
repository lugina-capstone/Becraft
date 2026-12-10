"use server";

import { headers } from "next/headers";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";

import {
  buildDummyUiUxDashboardData,
  buildUiUxDashboardDataFromApi,
  type UiUxAssessmentItem,
  type UiUxDashboardData,
  type UiUxRubricItem,
} from "./_components/ui-ux-data";

type PaginatedDraftResponse<T> = {
  status: string;
  data: T[];
  pagination?: { nextCursor?: string | null };
};

const MAX_PAGES = 50;

async function fetchAllUiUxPages<T>(
  endpointUrl: string,
  apiKey: string,
  eventId: string,
  assignmentId?: string,
): Promise<{ ok: true; rows: T[] } | { ok: false; detail: string }> {
  const allRows: T[] = [];
  let cursor: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const params = new URLSearchParams({ eventId, limit: "200" });
    if (assignmentId) params.set("assignmentId", assignmentId);
    if (cursor) params.set("cursor", cursor);

    const res = await fetch(`${endpointUrl}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });

    if (!res.ok) {
      let detail = `Endpoint UI/UX merespons status ${res.status}.`;
      try {
        const err = (await res.json()) as {
          message?: string;
          detail?: string;
        };
        detail = err.message || err.detail || detail;
      } catch {
        // Abaikan jika body bukan JSON.
      }
      return { ok: false, detail };
    }

    const json = (await res.json()) as PaginatedDraftResponse<T>;
    if (Array.isArray(json.data)) {
      allRows.push(...json.data);
    }
    cursor = json.pagination?.nextCursor ?? null;
    if (!cursor) break;
  }

  return { ok: true, rows: allRows };
}

export async function loadUiUxDashboardAction(input: {
  eventId?: string;
  assignmentId?: string;
}): Promise<
  { ok: true; data: UiUxDashboardData } | { ok: false; error: string }
> {
  const user = await requirePermission("assessment:manage");

  const eventId = input.eventId?.trim();
  const assignmentId = input.assignmentId?.trim();
  const apiKey = process.env.COMMIT_UI_UX_API_KEY?.trim();

  if (!eventId || !apiKey) {
    return {
      ok: true,
      data: buildDummyUiUxDashboardData(
        "Menampilkan data dummy (pilih acara UI/UX dan pastikan COMMIT_UI_UX_API_KEY terkonfigurasi).",
      ),
    };
  }

  // Cek izin pengajar per acara sebelum memanggil endpoint /api/v1/assessments/ui-ux.
  const event = await db.event.findUnique({
    where: { id: eventId },
    select: { id: true, organizationId: true, creatorId: true },
  });
  if (!event) {
    return { ok: false, error: "Acara tidak ditemukan." };
  }
  if (!user.isAdministrator) {
    const sameOrg = user.membership?.organization.id === event.organizationId;
    const isAllowed = user.isOrganizationAdmin || event.creatorId === user.id;
    if (!sameOrg || !isAllowed) {
      return {
        ok: false,
        error: "Anda tidak memiliki izin pengajar untuk mengakses acara ini.",
      };
    }
  }

  const hdrs = await headers();
  const host =
    hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto =
    hdrs.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  const origin = `${proto}://${host}`;

  try {
    const [summaryResult, rubricResult] = await Promise.all([
      fetchAllUiUxPages<UiUxAssessmentItem>(
        `${origin}/api/v1/assessments/ui-ux`,
        apiKey,
        eventId,
        assignmentId,
      ),
      fetchAllUiUxPages<UiUxRubricItem>(
        `${origin}/api/v1/assessments/ui-ux/rubric`,
        apiKey,
        eventId,
        assignmentId,
      ),
    ]);

    if (!summaryResult.ok) {
      return { ok: false, error: summaryResult.detail };
    }
    if (!rubricResult.ok) {
      return { ok: false, error: rubricResult.detail };
    }

    return {
      ok: true,
      data: buildUiUxDashboardDataFromApi(
        summaryResult.rows,
        rubricResult.rows,
      ),
    };
  } catch {
    return {
      ok: false,
      error: "Gagal menghubungi endpoint /api/v1/assessments/ui-ux.",
    };
  }
}
