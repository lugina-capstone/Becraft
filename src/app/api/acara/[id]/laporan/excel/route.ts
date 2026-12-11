import { apiError } from "@/lib/api/response";
import { db } from "@/lib/db";
import { loadEventResults } from "@/lib/event-results";
import { hasPermission } from "@/lib/rbac";
import { renderReportXlsx, reportFileSlug } from "@/lib/report-export";
import {
  applyReportFilters,
  parseReportFiltersFromUrl,
  summarizeReportFilters,
} from "@/lib/report-filter";
import { getCurrentUser } from "@/lib/session";
import { limitUserAction } from "@/lib/user-rate-limit";

/** Ekspor laporan perkembangan acara sebagai Microsoft Excel (.xlsx) sesuai cakupan filter. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/acara/[id]/laporan/excel">,
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  }
  const limited = await limitUserAction("download", user.id);
  if (limited) return limited;
  const { id } = await ctx.params;
  const event =
    hasPermission(user, "assessment:manage") && user.membership
      ? await db.event.findFirst({
          where: {
            id,
            organizationId: user.membership.organization.id,
            creatorId: user.id,
            status: { not: "DRAFT" },
          },
          select: {
            id: true,
            title: true,
            startsAt: true,
            endsAt: true,
            kkm: true,
          },
        })
      : null;
  if (!event) return apiError(404, "not_found", "Acara tidak ditemukan");

  const { milestones, rows } = await loadEventResults(event.id, event.kkm);
  const filters = parseReportFiltersFromUrl(new URL(request.url).searchParams);
  const { visibleMilestones, filteredRows, summary } = applyReportFilters(
    milestones,
    rows,
    filters,
  );
  const { summaryText } = summarizeReportFilters(filters, rows, milestones);

  const bytes = renderReportXlsx({
    eventTitle: event.title,
    organizationName: user.membership!.organization.name,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    kkm: event.kkm,
    generatedAt: new Date(),
    filterSummary: summaryText,
    milestones: visibleMilestones,
    rows: filteredRows,
    summary,
  });

  const slug = reportFileSlug(event.title);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="laporan-${slug}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
