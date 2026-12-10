"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import {
  issueCertificateIfEligible,
  requireAssessableEvent,
  requireOwnAssessableEvent,
} from "@/lib/assessment";
import { db } from "@/lib/db";
import { eventPhase, milestoneScore } from "@/lib/event-rules";
import { formatDateTime } from "@/lib/format";
import type { NotificationPayload } from "@/lib/notification-format";
import { emailNotification, notify } from "@/lib/notifications";
import { isRevisionOverdue, revisionDueError } from "@/lib/submission-helpers";
import {
  gradeDraftSchema,
  gradeSchema,
  revisionSchema,
} from "@/lib/validations/event";

export type GradeActionState = {
  ok?: boolean;
  error?: string;
  savedAt?: string;
};

/** Pengumpulan versi terbaru yang menunggu dinilai (atau revisinya lewat tenggat), di acara organisasi penilai. */
async function pendingSubmission(
  submissionId: string,
  options?: { allowOverdueRevision?: boolean },
) {
  const submission = await db.submission.findUnique({
    where: { id: submissionId },
    include: {
      user: { select: { name: true } },
      revisionRequest: { select: { dueAt: true } },
      milestone: {
        include: {
          event: { select: { id: true, title: true } },
          rubric: { include: { criteria: { select: { id: true } } } },
        },
      },
    },
  });
  if (!submission) return { error: "Pengumpulan tidak ditemukan." } as const;
  const ctx = await requireAssessableEvent(submission.milestone.eventId);
  const newer = await db.submission.count({
    where: {
      milestoneId: submission.milestoneId,
      userId: submission.userId,
      version: { gt: submission.version },
    },
  });
  const canGradeExpiredRevision =
    Boolean(options?.allowOverdueRevision) &&
    submission.status === "REVISION_REQUESTED" &&
    isRevisionOverdue(submission.revisionRequest?.dueAt);
  if (
    newer > 0 ||
    (submission.status !== "SUBMITTED" && !canGradeExpiredRevision)
  )
    return { error: "Pengumpulan ini sudah diproses." } as const;
  return { submission, ...ctx } as const;
}

/** Kirim nilai rubrik 1–5 per kriteria untuk satu pengumpulan. */
export async function gradeSubmissionAction(
  submissionId: string,
  input: unknown,
): Promise<GradeActionState> {
  const found = await pendingSubmission(submissionId, {
    allowOverdueRevision: true,
  });
  if ("error" in found) return { error: found.error };
  const { submission, user } = found;
  const parsed = gradeSchema.safeParse(input);
  if (!parsed.success) return { error: "Lengkapi skor setiap kriteria." };
  const criteria = submission.milestone.rubric?.criteria ?? [];
  const byId = new Map(parsed.data.scores.map((s) => [s.criterionId, s.score]));
  if (criteria.length === 0 || criteria.some((c) => !byId.has(c.id)))
    return { error: "Lengkapi skor setiap kriteria." };
  const scores = criteria.map((c) => ({
    criterionId: c.id,
    score: byId.get(c.id)!,
  }));
  const result = milestoneScore(scores.map((s) => s.score));

  try {
    await db.$transaction([
      db.grade.create({
        data: {
          submissionId,
          graderId: user.id,
          totalScore: result.total,
          maxScore: result.max,
          score: result.score,
          feedback: parsed.data.feedback,
          scores: { create: scores },
        },
      }),
      db.submission.update({
        where: { id: submissionId, status: submission.status },
        data: { status: "GRADED" },
      }),
      // Nilai sudah final, jadi draf semua penilai untuk kiriman ini tidak terpakai lagi.
      db.gradeDraft.deleteMany({ where: { submissionId } }),
    ]);
  } catch {
    return { error: "Pengumpulan ini sudah diproses." };
  }
  const { milestone } = submission;
  await notify([submission.userId], "grade.published", {
    eventId: milestone.event.id,
    eventTitle: milestone.event.title,
    milestoneTitle: milestone.title,
    milestoneOrder: String(milestone.order),
    score: String(result.score),
  });
  await issueCertificateIfEligible(milestone.event.id, submission.userId);
  refresh();
  return { ok: true };
}

/** Simpan draf penilaian milik penilai yang login di `grade_drafts`; tidak terlihat peserta maupun penilai lain. */
export async function saveGradeDraftAction(
  submissionId: string,
  input: unknown,
): Promise<GradeActionState> {
  const found = await pendingSubmission(submissionId, {
    allowOverdueRevision: true,
  });
  if ("error" in found) return { error: found.error };
  const { submission, user } = found;
  const parsed = gradeDraftSchema.safeParse(input);
  if (!parsed.success)
    return { error: "Periksa kembali isian draf penilaian." };
  const validIds = new Set(
    (submission.milestone.rubric?.criteria ?? []).map((c) => c.id),
  );
  const scoreMap: Record<string, number> = {};
  for (const s of parsed.data.scores) {
    if (validIds.has(s.criterionId)) scoreMap[s.criterionId] = s.score;
  }
  const hasScores = Object.keys(scoreMap).length > 0;
  if (!hasScores && !parsed.data.feedback) {
    await db.gradeDraft.deleteMany({
      where: { submissionId, graderId: user.id },
    });
    refresh();
    return { ok: true };
  }
  const saved = await db.gradeDraft.upsert({
    where: { submissionId_graderId: { submissionId, graderId: user.id } },
    create: {
      submissionId,
      graderId: user.id,
      scores: scoreMap,
      feedback: parsed.data.feedback,
    },
    update: {
      scores: scoreMap,
      feedback: parsed.data.feedback,
    },
    select: { updatedAt: true },
  });
  refresh();
  return { ok: true, savedAt: saved.updatedAt.toISOString() };
}

/** Minta peserta memperbaiki pengumpulan; peserta lalu mengirim versi berikutnya. */
export async function requestRevisionAction(
  submissionId: string,
  input: unknown,
): Promise<GradeActionState> {
  const found = await pendingSubmission(submissionId);
  if ("error" in found) return { error: found.error };
  const { submission, user, event } = found;
  if (eventPhase(event) !== "ongoing") {
    return {
      error:
        "Revisi hanya bisa diminta selama acara berlangsung. Beri nilai untuk versi ini.",
    };
  }
  const parsed = revisionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const dueError = revisionDueError(parsed.data.dueAt, event.endsAt);
  if (dueError) return { error: dueError };
  const focusPoints = parsed.data.focusPoints.map((fp) =>
    fp.detail ? { title: fp.title, detail: fp.detail } : { title: fp.title },
  );
  try {
    await db.$transaction([
      db.revisionRequest.create({
        data: {
          submissionId,
          requestedById: user.id,
          note: parsed.data.note,
          focusPoints,
          dueAt: parsed.data.dueAt,
        },
      }),
      db.submission.update({
        where: { id: submissionId, status: "SUBMITTED" },
        data: { status: "REVISION_REQUESTED" },
      }),
      // Draf penilai lain dibiarkan: revisi yang lewat batas masih bisa mereka nilai.
      db.gradeDraft.deleteMany({
        where: { submissionId, graderId: user.id },
      }),
    ]);
  } catch {
    return { error: "Pengumpulan ini sudah diproses." };
  }
  const { milestone } = submission;
  await notify([submission.userId], "revision.requested", {
    eventId: milestone.event.id,
    eventTitle: milestone.event.title,
    milestoneTitle: milestone.title,
    milestoneOrder: String(milestone.order),
  });
  refresh();
  return { ok: true };
}

const reminderSchema = z.object({
  eventId: z.string().min(1),
  milestoneId: z.string().min(1),
  userId: z.string().min(1),
  message: z
    .string()
    .trim()
    .min(10, "Pesan pengingat minimal 10 karakter.")
    .max(1000, "Pesan pengingat maksimal 1000 karakter."),
});

const REMINDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

type ReminderType = "task.reminder" | "survey.reminder";

/**
 * Kirim pengingat paling banyak sekali per 24 jam untuk peserta, jenis, dan milestone yang sama.
 * Kunci advisory membuat dua permintaan bersamaan diperiksa bergantian, jadi tidak lolos keduanya.
 * Mengembalikan pesan penolakan, atau `null` jika pengingat terkirim.
 */
async function sendReminderOnce(
  userId: string,
  type: ReminderType,
  payload: NotificationPayload & { milestoneId: string },
) {
  const lockKey = `${type}:${userId}:${payload.milestoneId}`;
  const rejection = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))::text`;
    const last = await tx.notification.findFirst({
      where: {
        userId,
        type,
        createdAt: { gt: new Date(Date.now() - REMINDER_COOLDOWN_MS) },
        payload: { path: ["milestoneId"], equals: payload.milestoneId },
      },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (last) {
      const next = new Date(last.createdAt.getTime() + REMINDER_COOLDOWN_MS);
      return `Pengingat untuk peserta ini sudah dikirim dalam 24 jam terakhir. Kirim lagi setelah ${formatDateTime(next)} WIB.`;
    }
    await tx.notification.create({ data: { userId, type, payload } });
    return null;
  });
  if (rejection === null) void emailNotification([userId], type, payload);
  return rejection;
}

/** Kirim pengingat tugas ke peserta yang belum mengumpulkan milestone (#23). */
export async function sendTaskReminderAction(
  input: unknown,
): Promise<GradeActionState> {
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const { eventId, milestoneId, userId, message } = parsed.data;
  const { event } = await requireOwnAssessableEvent(eventId);
  const [milestone, enrollment, existing] = await Promise.all([
    db.milestone.findFirst({
      where: { id: milestoneId, eventId },
      select: { id: true, order: true, title: true },
    }),
    db.enrollment.findUnique({
      where: { eventId_userId: { eventId, userId } },
      select: { id: true },
    }),
    db.submission.count({ where: { milestoneId, userId } }),
  ]);
  if (!milestone || !enrollment)
    return { error: "Peserta atau milestone tidak ditemukan." };
  if (existing > 0)
    return { error: "Peserta sudah mengumpulkan tugas untuk milestone ini." };
  const cooldown = await sendReminderOnce(userId, "task.reminder", {
    eventId: event.id,
    eventTitle: event.title,
    milestoneId: milestone.id,
    milestoneTitle: milestone.title,
    milestoneOrder: String(milestone.order),
    message,
  });
  if (cooldown) return { error: cooldown };
  refresh();
  return { ok: true };
}

/** Kirim pengingat survei ke peserta yang sudah kumpul tugas tetapi belum mengisi survei (#24). */
export async function sendSurveyReminderAction(
  input: unknown,
): Promise<GradeActionState> {
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]!.message };
  const { eventId, milestoneId, userId, message } = parsed.data;
  const { event } = await requireOwnAssessableEvent(eventId);
  const [milestone, enrollment] = await Promise.all([
    db.milestone.findFirst({
      where: { id: milestoneId, eventId },
      select: {
        id: true,
        order: true,
        title: true,
        survey: {
          select: {
            id: true,
            responses: { where: { userId }, select: { id: true } },
          },
        },
      },
    }),
    db.enrollment.findUnique({
      where: { eventId_userId: { eventId, userId } },
      select: { id: true },
    }),
  ]);
  if (!milestone || !enrollment || !milestone.survey)
    return { error: "Survei atau peserta tidak ditemukan." };
  if (milestone.survey.responses.length > 0)
    return { error: "Peserta sudah mengisi survei milestone ini." };
  const cooldown = await sendReminderOnce(userId, "survey.reminder", {
    eventId: event.id,
    eventTitle: event.title,
    milestoneId: milestone.id,
    milestoneTitle: milestone.title,
    milestoneOrder: String(milestone.order),
    message,
  });
  if (cooldown) return { error: cooldown };
  refresh();
  return { ok: true };
}
