import { apiError } from "@/lib/api/response";
import {
  beritaAcaraNumber,
  renderBeritaAcaraPdf,
} from "@/lib/berita-acara-pdf";
import { db } from "@/lib/db";
import { hasPermission, roleLabels } from "@/lib/rbac";
import { reportFileSlug } from "@/lib/report-export";
import { getCurrentUser } from "@/lib/session";

/** Berita acara pelaksanaan kegiatan (PDF A4 potret) berisi rincian acara dan seluruh pesertanya. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/acara/[id]/laporan/berita-acara">,
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  }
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
            closedAt: true,
            createdAt: true,
            enrollments: {
              orderBy: { user: { name: "asc" } },
              select: {
                user: { select: { name: true } },
                team: { select: { name: true } },
              },
            },
          },
        })
      : null;
  if (!event) return apiError(404, "not_found", "Acara tidak ditemukan");

  const bytes = await renderBeritaAcaraPdf({
    number: beritaAcaraNumber(event.id, event.startsAt ?? event.createdAt),
    eventTitle: event.title,
    organizationName: user.membership!.organization.name,
    creatorName: user.name,
    creatorRole: roleLabels[user.membership!.role],
    startsAt: event.startsAt,
    // Acara yang ditutup lebih awal berakhir pada tanggal penutupannya.
    endsAt:
      event.closedAt && (!event.endsAt || event.closedAt < event.endsAt)
        ? event.closedAt
        : event.endsAt,
    generatedAt: new Date(),
    participants: event.enrollments.map((en) => ({
      name: en.user.name,
      team: en.team?.name ?? null,
    })),
  });

  const slug = reportFileSlug(event.title);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="berita-acara-${slug}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
