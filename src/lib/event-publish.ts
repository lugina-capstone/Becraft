import "server-only";

import { db } from "@/lib/db";
import { milestoneDueOrderViolations } from "@/lib/event-rules";

/** Daftar hal yang belum lengkap sebelum acara bisa diterbitkan. */
export async function publishIssues(eventId: string) {
  const event = await db.event.findUniqueOrThrow({
    where: { id: eventId },
    include: {
      milestones: { include: { rubric: { select: { archivedAt: true } } } },
      certificateTemplate: { select: { layout: true, fileId: true } },
    },
  });
  const issues: string[] = [];
  if (!event.fieldId) issues.push("Bidang acara belum dipilih.");
  if (!event.startsAt || !event.endsAt)
    issues.push("Periode acara belum diisi.");
  if (event.milestones.length === 0) issues.push("Belum ada milestone.");
  const { startsAt, endsAt } = event;
  if (
    startsAt &&
    endsAt &&
    event.milestones.some(
      (m) => !m.dueAt || m.dueAt < startsAt || m.dueAt > endsAt,
    )
  )
    issues.push("Tenggat milestone harus berada dalam periode acara.");
  if (
    milestoneDueOrderViolations(
      [...event.milestones]
        .sort((a, b) => a.order - b.order)
        .map((m) => m.dueAt),
    ).length > 0
  )
    issues.push(
      "Tenggat tiap milestone harus setelah tanggal tenggat milestone sebelumnya.",
    );
  if (event.milestones.some((m) => m.rubric?.archivedAt))
    issues.push("Ada milestone dengan rubrik yang sudah diarsipkan.");
  if (event.milestones.some((m) => !m.rubricId))
    issues.push("Ada milestone tanpa rubrik.");
  if (event.certificateEnabled) {
    if (event.certificateTemplate?.layout === "custom") {
      if (!event.certificateTemplate.fileId) {
        issues.push("Templat sertifikat kustom belum diunggah.");
      }
    } else if (!event.certificateTitle) {
      issues.push("Rincian sertifikat belum lengkap.");
    }
  }
  return issues;
}
