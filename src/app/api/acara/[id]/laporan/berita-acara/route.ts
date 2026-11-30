import { apiError } from "@/lib/api/response";
import {
  beritaAcaraNumber,
  renderBeritaAcaraPdf,
} from "@/lib/berita-acara-pdf";
import { db } from "@/lib/db";
import { eventEndedAt, eventPhase } from "@/lib/event-rules";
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
            status: true,
            participantType: true,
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
  // Selama acara masih terbuka, data peserta masih bisa berubah.
  const phase = eventPhase(event);
  if (phase !== "finished" && phase !== "archived") {
    return apiError(
      409,
      "event_not_finished",
      "Berita acara tersedia setelah acara selesai atau ditutup",
    );
  }

  const endedAt = eventEndedAt(event);
  const bytes = await renderBeritaAcaraPdf({
    number: beritaAcaraNumber(event.id, event.startsAt ?? event.createdAt),
    eventTitle: event.title,
    organizationName: user.membership!.organization.name,
    creatorName: user.name,
    creatorRole: roleLabels[user.membership!.role],
    // Acara yang ditutup sebelum jadwal mulai tidak ditulis sebagai rentang terbalik.
    startsAt:
      event.startsAt && endedAt && event.startsAt > endedAt
        ? endedAt
        : event.startsAt,
    endsAt: endedAt,
    generatedAt: new Date(),
    teamEvent: event.participantType === "TEAM",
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
