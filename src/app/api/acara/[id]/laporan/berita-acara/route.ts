import { apiError } from "@/lib/api/response";
import {
  beritaAcaraNumber,
  renderBeritaAcaraPdf,
} from "@/lib/berita-acara-pdf";
import { db } from "@/lib/db";
import {
  BERITA_ACARA_UNAVAILABLE,
  beritaAcaraAvailability,
  eventEndedAt,
} from "@/lib/event-rules";
import { hasPermission, roleLabels } from "@/lib/rbac";
import { reportFileSlug } from "@/lib/report-export";
import { getCurrentUser } from "@/lib/session";
import { limitUserAction } from "@/lib/user-rate-limit";

/** Berita acara pelaksanaan kegiatan (PDF A4 potret) berisi rincian acara dan seluruh pesertanya. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/acara/[id]/laporan/berita-acara">,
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
  const availability = beritaAcaraAvailability(event);
  if (availability !== "ready") {
    return apiError(
      409,
      availability === "open" ? "event_not_finished" : "event_never_started",
      BERITA_ACARA_UNAVAILABLE[availability],
    );
  }

  const endedAt = eventEndedAt(event);
  const bytes = await renderBeritaAcaraPdf({
    number: beritaAcaraNumber(event.id, event.startsAt ?? event.createdAt),
    eventTitle: event.title,
    organizationName: user.membership!.organization.name,
    creatorName: user.name,
    creatorRole: roleLabels[user.membership!.role],
    startsAt: event.startsAt,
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
