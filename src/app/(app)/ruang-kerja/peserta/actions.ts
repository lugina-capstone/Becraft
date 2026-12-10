"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireOwnAssessableEvent } from "@/lib/assessment";
import { db } from "@/lib/db";

export type ParticipantReviewActionState = {
  ok?: boolean;
  error?: string;
  reviewedAt?: string | null;
};

const reviewSchema = z.object({
  eventId: z.string().min(1),
  milestoneId: z.string().min(1),
  userId: z.string().min(1),
  reviewed: z.boolean(),
  internalNote: z
    .string()
    .trim()
    .max(2000, "Catatan internal maksimal 2000 karakter.")
    .optional()
    .transform((v) => v || null),
});

/**
 * Simpan status "Sudah ditinjau" dan "Catatan internal" guru per peserta × milestone (#37).
 * Disimpan di `participant_milestone_reviews`, terpisah dari `survey_responses`.
 */
export async function saveParticipantReviewAction(
  input: unknown,
): Promise<ParticipantReviewActionState> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const { eventId, milestoneId, userId, reviewed, internalNote } = parsed.data;
  const { user } = await requireOwnAssessableEvent(eventId);

  const [milestone, enrollment] = await Promise.all([
    db.milestone.findFirst({
      where: { id: milestoneId, eventId },
      select: { id: true },
    }),
    db.enrollment.findUnique({
      where: { eventId_userId: { eventId, userId } },
      select: { id: true },
    }),
  ]);
  if (!milestone || !enrollment)
    return { error: "Peserta atau milestone tidak ditemukan." };

  const reviewedAt = reviewed ? new Date() : null;
  if (!reviewed && !internalNote) {
    await db.participantMilestoneReview.deleteMany({
      where: { milestoneId, userId },
    });
    refresh();
    return { ok: true, reviewedAt: null };
  }

  await db.participantMilestoneReview.upsert({
    where: { milestoneId_userId: { milestoneId, userId } },
    create: {
      milestoneId,
      userId,
      reviewedAt,
      reviewedById: reviewed ? user.id : null,
      internalNote,
    },
    update: {
      reviewedAt,
      reviewedById: reviewed ? user.id : null,
      internalNote,
    },
  });
  refresh();
  return { ok: true, reviewedAt: reviewedAt?.toISOString() ?? null };
}
