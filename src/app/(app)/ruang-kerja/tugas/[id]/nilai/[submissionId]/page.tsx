import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  HistoryIcon,
  InfoIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ReminderForm } from "@/app/(app)/ruang-kerja/tugas/[id]/_components/reminder-form";
import {
  SubmissionPreview,
  type PreviewVersion,
} from "@/app/(app)/ruang-kerja/tugas/[id]/_components/submission-preview";
import { GradePanel } from "@/app/(app)/ruang-kerja/tugas/[id]/nilai/[submissionId]/_components/grade-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAssessableEvent } from "@/lib/assessment";
import { db } from "@/lib/db";
import { eventPhase } from "@/lib/event-rules";
import {
  formatDate,
  formatDateTime,
  formatScore,
  toWibInput,
} from "@/lib/format";
import {
  awaitsReview,
  filesOfSubmission,
  isRevisionOverdue,
  parseGradeDraftScores,
  parseRevisionFocusPoints,
} from "@/lib/submission-helpers";

export const metadata: Metadata = { title: "Penilaian peserta" };

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function GradePage({
  params,
}: PageProps<"/ruang-kerja/tugas/[id]/nilai/[submissionId]">) {
  const { id, submissionId } = await params;
  const { event, user, isOwner } = await requireAssessableEvent(id);
  const submission = await db.submission.findFirst({
    where: { id: submissionId, milestone: { eventId: id } },
    include: {
      user: { select: { name: true, email: true } },
      milestone: {
        include: {
          rubric: {
            include: { criteria: { orderBy: { order: "asc" } } },
          },
          survey: {
            include: {
              questions: { orderBy: { order: "asc" } },
            },
          },
        },
      },
    },
  });
  if (!submission) notFound();
  const { milestone } = submission;

  const [versions, survey, enrollment, peerEnrollments, nextMilestone] =
    await Promise.all([
      db.submission.findMany({
        where: { milestoneId: milestone.id, userId: submission.userId },
        orderBy: { version: "desc" },
        include: {
          file: {
            select: { id: true, name: true, size: true, contentType: true },
          },
          files: {
            orderBy: { position: "asc" },
            include: {
              file: {
                select: { id: true, name: true, size: true, contentType: true },
              },
            },
          },
          revisionRequest: {
            include: { requestedBy: { select: { name: true } } },
          },
          grade: {
            include: {
              grader: { select: { name: true } },
              scores: { include: { criterion: true } },
            },
          },
          gradeDrafts: {
            where: { graderId: user.id },
            take: 1,
            select: { scores: true, feedback: true, updatedAt: true },
          },
        },
      }),
      milestone.survey
        ? db.surveyResponse.findUnique({
            where: {
              surveyId_userId: {
                surveyId: milestone.survey.id,
                userId: submission.userId,
              },
            },
            // Jawaban survei hanya untuk pembuat acara; pengajar lain cukup tahu statusnya.
            include: { answers: isOwner },
          })
        : Promise.resolve(null),
      db.enrollment.findUnique({
        where: { eventId_userId: { eventId: id, userId: submission.userId } },
        select: { team: { select: { name: true } } },
      }),
      db.enrollment.findMany({
        where: { eventId: id },
        orderBy: { user: { name: "asc" } },
        select: {
          userId: true,
          user: {
            select: {
              submissions: {
                where: { milestoneId: milestone.id },
                orderBy: { version: "desc" },
                take: 1,
                select: {
                  id: true,
                  status: true,
                  revisionRequest: { select: { dueAt: true } },
                },
              },
            },
          },
        },
      }),
      db.milestone.findFirst({
        where: { eventId: id, order: milestone.order + 1 },
        select: { order: true, title: true },
      }),
    ]);

  const latest = versions[0]!;
  const gradeDraft = latest.gradeDrafts[0] ?? null;
  const previous = versions[1] ?? null;
  const revisionOverdue =
    latest.status === "REVISION_REQUESTED" &&
    isRevisionOverdue(latest.revisionRequest?.dueAt);
  const latestRevisionFocuses = latest.revisionRequest
    ? parseRevisionFocusPoints(latest.revisionRequest.focusPoints)
    : [];
  const prevRevisionRequest = previous?.revisionRequest ?? null;
  const prevRevisionFocuses = prevRevisionRequest
    ? parseRevisionFocusPoints(prevRevisionRequest.focusPoints)
    : [];
  const canGrade =
    (latest.status === "SUBMITTED" || revisionOverdue) &&
    Boolean(milestone.rubric);
  const surveyPending = Boolean(milestone.survey && !survey);
  const isRevisedIncoming = latest.version > 1 && latest.status === "SUBMITTED";
  const isRevisedGraded = latest.version > 1 && latest.status === "GRADED";
  const firstName =
    submission.user.name.split(/\s+/)[0] ?? submission.user.name;

  // Peserta berikutnya: prioritaskan peserta lain yang perlu dinilai di milestone sama,
  // jika tidak ada lanjut ke peserta berikutnya sesuai urutan abjad.
  const peers = peerEnrollments.filter((p) => p.userId !== submission.userId);
  const nextNeedReview = peers.find((p) => {
    const sub = p.user.submissions[0];
    return sub && awaitsReview(sub);
  });
  const currentIdx = peerEnrollments.findIndex(
    (p) => p.userId === submission.userId,
  );
  const nextAlphabetical =
    peerEnrollments.length > 1 && currentIdx >= 0
      ? peerEnrollments[(currentIdx + 1) % peerEnrollments.length]
      : null;
  const nextTarget = nextNeedReview ?? nextAlphabetical;
  const nextHref = nextTarget
    ? nextTarget.user.submissions[0]
      ? `/ruang-kerja/tugas/${id}/nilai/${nextTarget.user.submissions[0].id}`
      : `/ruang-kerja/tugas/${id}/belum/${milestone.id}/${nextTarget.userId}`
    : null;

  function toPreview(v: (typeof versions)[number]): PreviewVersion {
    return {
      id: v.id,
      version: v.version,
      submittedAtLabel: formatDateTime(v.submittedAt),
      files: filesOfSubmission(v),
      link: v.link,
      text: v.text,
      revisionNote: v.revisionNote,
      revisionRequest: v.revisionRequest
        ? {
            requestedByName: v.revisionRequest.requestedBy.name,
            note: v.revisionRequest.note,
            dueAtLabel: v.revisionRequest.dueAt
              ? formatDateTime(v.revisionRequest.dueAt)
              : null,
            createdAtLabel: formatDate(v.revisionRequest.createdAt),
            focusPoints: parseRevisionFocusPoints(
              v.revisionRequest.focusPoints,
            ),
          }
        : null,
      grade: v.grade
        ? {
            scoreLabel: formatScore(v.grade.score),
            graderName: v.grade.grader.name,
            feedback: v.grade.feedback,
            scores: [...v.grade.scores]
              .sort((a, b) => a.criterion.order - b.criterion.order)
              .map((s) => ({
                criterionName: s.criterion.name,
                score: s.score,
              })),
          }
        : null,
    };
  }

  const pageTitle =
    latest.status === "REVISION_REQUESTED"
      ? "Permintaan revisi terkirim"
      : isRevisedIncoming
        ? `Periksa ulang revisi versi ${latest.version}`
        : isRevisedGraded
          ? "Hasil pemeriksaan ulang"
          : latest.status === "GRADED"
            ? "Hasil penilaian peserta"
            : "Penilaian peserta";

  const pageDescription =
    latest.status === "REVISION_REQUESTED"
      ? "Pantau unggahan ulang peserta dan lihat kembali arahan perbaikan."
      : isRevisedIncoming
        ? "Cocokkan perbaikan dengan catatan guru, lalu tentukan nilai terbaru."
        : isRevisedGraded
          ? `Nilai versi ${latest.version} telah diterbitkan. Versi sebelumnya tetap tersedia sebagai riwayat.`
          : latest.status === "GRADED"
            ? "Tinjau nilai yang telah diterbitkan, bukti pekerjaan, dan umpan balik guru."
            : surveyPending
              ? "Tugas sudah dikumpulkan. Penilaian tetap dapat dilakukan saat survei belum diisi."
              : "Tinjau hasil pekerjaan, pilih skor rubrik, lalu sampaikan umpan balik.";

  const surveyReminderMessage = `Halo ${firstName}, silakan isi survei milestone ${milestone.order}${nextMilestone ? ` untuk membuka milestone ${nextMilestone.order}` : ""}. Tugas Anda sudah dikumpulkan.`;

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/ruang-kerja/tugas" className="hover:text-foreground">
          Tugas &amp; Penilaian
        </Link>{" "}
        /{" "}
        <Link
          href={`/ruang-kerja/tugas/${id}`}
          className="hover:text-foreground"
        >
          {event.title}
        </Link>{" "}
        / Penilaian
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-display text-foreground">{pageTitle}</h1>
          <p className="text-small text-muted-foreground">{pageDescription}</p>
        </div>
        {nextHref && (
          <Link
            href={nextHref}
            className={buttonVariants({
              variant: "secondary",
              size: "sm",
              className: "w-fit shrink-0",
            })}
          >
            Peserta berikutnya
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        )}
      </div>

      <section className="flex flex-col gap-4 rounded-2xl bg-primary-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-500 text-body-strong text-inverse">
            {initials(submission.user.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-h2 text-foreground">{submission.user.name}</h2>
            <p className="text-small text-label">
              {enrollment?.team ? `${enrollment.team.name} | ` : "Peserta | "}
              {event.title}
            </p>
            <p className="text-caption text-muted-foreground">
              Milestone {milestone.order} | {milestone.title}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <p className="flex items-center gap-1.5 text-small text-label">
            <CheckCircle2Icon
              aria-hidden="true"
              className="size-4 text-success-500"
            />
            Versi {latest.version} dikumpulkan{" "}
            {formatDateTime(latest.submittedAt)} WIB
          </p>
          {latest.grade ? (
            <span className="text-caption text-success-700">
              {isRevisedGraded ? "Dinilai ulang" : "Dinilai"}{" "}
              {formatDate(latest.grade.gradedAt)}
            </span>
          ) : prevRevisionRequest?.dueAt && isRevisedIncoming ? (
            <span className="text-caption text-muted-foreground">
              Batas revisi {formatDateTime(prevRevisionRequest.dueAt)} WIB
            </span>
          ) : milestone.dueAt ? (
            <span className="text-caption text-muted-foreground">
              Tenggat {formatDateTime(milestone.dueAt)} WIB
            </span>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {isRevisedIncoming && (
            <section className="flex flex-col gap-1.5 rounded-2xl border border-primary-200 bg-primary-50 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary" size="sm">
                  Revisi versi {latest.version} diterima
                </Badge>
                {prevRevisionRequest?.dueAt && (
                  <span className="text-caption text-primary-700">
                    {latest.submittedAt <= prevRevisionRequest.dueAt
                      ? "Sebelum batas revisi"
                      : "Setelah batas revisi"}
                  </span>
                )}
              </div>
              <h2 className="text-h3 text-foreground">
                {firstName} telah mengirim perbaikan
              </h2>
              <p className="text-small text-label">
                Versi {latest.version} | {formatDateTime(latest.submittedAt)}{" "}
                WIB. Tinjau pembaruan di bawah, cocokkan dengan arahan revisi,
                lalu tentukan nilai terbaru.
              </p>
            </section>
          )}

          {latest.status === "REVISION_REQUESTED" && (
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={revisionOverdue ? "danger" : "warning"}
                  className="w-fit"
                >
                  {revisionOverdue ? "Batas revisi terlewat" : "Revisi"}
                </Badge>
                {latest.revisionRequest?.dueAt && (
                  <span className="text-caption text-muted-foreground">
                    Batas revisi: {formatDateTime(latest.revisionRequest.dueAt)}{" "}
                    WIB
                  </span>
                )}
              </div>
              <h2 className="text-h2 text-foreground">
                {revisionOverdue
                  ? "Peserta tidak mengirim revisi tepat waktu"
                  : "Menunggu unggah ulang peserta"}
              </h2>
              {latest.revisionRequest && (
                <p className="text-caption text-muted-foreground">
                  Revisi diminta oleh {latest.revisionRequest.requestedBy.name}
                </p>
              )}
              <p className="text-small whitespace-pre-line text-label">
                {latest.revisionRequest?.note}
              </p>
              {latestRevisionFocuses.length > 0 && (
                <ol className="flex flex-col gap-1.5 text-small text-label">
                  {latestRevisionFocuses.map((fp, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-semibold text-primary-600">
                        {String(idx + 1).padStart(2, "0")}.
                      </span>
                      <span>
                        <span className="font-semibold">{fp.title}</span>
                        {fp.detail ? ` — ${fp.detail}` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {revisionOverdue && (
                <p className="text-caption text-muted-foreground">
                  Anda dapat langsung memberi nilai pada versi ini melalui
                  lembar penilaian di samping.
                </p>
              )}
            </section>
          )}

          <SubmissionPreview
            key={latest.id}
            latest={toPreview(latest)}
            previous={previous ? toPreview(previous) : null}
          />

          {surveyPending && isOwner && (
            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <AlertCircleIcon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-warning-700"
                />
                <div className="flex flex-col gap-1">
                  <h2 className="text-h3 text-foreground">
                    Survei milestone {milestone.order} belum diisi
                  </h2>
                  <p className="text-small text-label">
                    Tugas sudah diterima dan dapat dinilai.{" "}
                    {nextMilestone
                      ? `Milestone ${nextMilestone.order} terbuka setelah ${firstName} mengirim survei milestone ${milestone.order}.`
                      : `Sertifikat baru dapat terbit setelah ${firstName} melengkapi survei milestone ${milestone.order}.`}
                  </p>
                </div>
              </div>
              <ReminderForm
                kind="survey"
                eventId={id}
                milestoneId={milestone.id}
                milestoneOrder={milestone.order}
                userId={submission.userId}
                participantFirstName={firstName}
                defaultMessage={surveyReminderMessage}
                compact
              />
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {canGrade ? (
            <GradePanel
              submissionId={latest.id}
              participantName={submission.user.name}
              milestoneLabel={`Milestone ${milestone.order} | ${milestone.title}`}
              heading={
                isRevisedIncoming
                  ? `Penilaian ulang versi ${latest.version}`
                  : "Lembar penilaian"
              }
              kkm={event.kkm}
              canRequestRevision={
                latest.status === "SUBMITTED" && eventPhase(event) === "ongoing"
              }
              maxRevisionDueAt={
                event.endsAt ? toWibInput(event.endsAt) : undefined
              }
              initialDraft={
                gradeDraft
                  ? {
                      scores: parseGradeDraftScores(
                        gradeDraft.scores,
                        milestone.rubric!.criteria.map((c) => c.id),
                      ),
                      feedback: gradeDraft.feedback ?? "",
                      savedAtLabel: `${formatDateTime(gradeDraft.updatedAt)} WIB`,
                    }
                  : null
              }
              criteria={milestone.rubric!.criteria.map((c) => ({
                id: c.id,
                name: c.name,
                description: c.description,
                levels: [c.level1, c.level2, c.level3, c.level4, c.level5],
              }))}
            />
          ) : (
            <section className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-h3 text-foreground">
                {latest.grade ? "Nilai diterbitkan" : "Nilai terbaru"}
              </h2>
              <p className="text-small text-muted-foreground">
                {latest.grade
                  ? `Versi ${latest.version} sudah dinilai: ${formatScore(latest.grade.score)} / 100.`
                  : "Nilai ditetapkan setelah peserta mengirim revisi dan diperiksa ulang."}
              </p>
            </section>
          )}

          {prevRevisionRequest && (
            <section className="flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-h3 text-foreground">
                Arahan revisi sebagai pembanding
              </h2>
              <p className="text-caption text-muted-foreground">
                {prevRevisionRequest.requestedBy.name} |{" "}
                {formatDateTime(prevRevisionRequest.createdAt)} WIB
              </p>
              <p className="text-small whitespace-pre-line text-label">
                {prevRevisionRequest.note}
              </p>
              {prevRevisionFocuses.length > 0 && (
                <ol className="flex flex-col gap-1 pl-4 text-caption text-label">
                  {prevRevisionFocuses.map((fp, idx) => (
                    <li key={idx} className="list-decimal">
                      <span className="font-medium">{fp.title}</span>
                      {fp.detail ? ` — ${fp.detail}` : ""}
                    </li>
                  ))}
                </ol>
              )}
              {prevRevisionRequest.dueAt && (
                <p className="text-caption text-warning-700">
                  Batas revisi: {formatDateTime(prevRevisionRequest.dueAt)} WIB
                </p>
              )}
            </section>
          )}

          {versions.length > 1 && (
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <HistoryIcon
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
                <h2 className="text-h3 text-foreground">Riwayat pengumpulan</h2>
              </div>
              <ol className="flex flex-col divide-y divide-border">
                {versions.map((v, idx) => (
                  <li
                    key={v.id}
                    className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="text-small-strong text-foreground">
                      Versi {v.version} | {formatDateTime(v.submittedAt)} WIB
                    </span>
                    <span className="text-caption text-muted-foreground">
                      {idx === 0
                        ? v.grade
                          ? `Nilai ${formatScore(v.grade.score)} | Pengiriman terbaru`
                          : "Pengiriman terbaru"
                        : v.grade
                          ? `Nilai ${formatScore(v.grade.score)} | Riwayat versi sebelumnya`
                          : "Revisi | Riwayat versi sebelumnya"}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {milestone.survey && (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-h3 text-foreground">
                Survei milestone {milestone.order}
              </h2>
              {survey && !isOwner ? (
                <p className="text-small text-muted-foreground">
                  Peserta sudah mengisi survei. Jawaban survei hanya bisa
                  dilihat pembuat acara.
                </p>
              ) : survey ? (
                <dl className="flex flex-col gap-2 text-small">
                  {milestone.survey.questions.map((q) => (
                    <div key={q.id} className="flex flex-col">
                      <dt className="text-muted-foreground">{q.text}</dt>
                      <dd className="text-foreground">
                        {survey.answers.find((a) => a.questionId === q.id)
                          ?.value ?? "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-small text-muted-foreground">
                  Peserta belum mengisi survei.{" "}
                  {isOwner
                    ? "Gunakan formulir pengingat di kiri jika diperlukan."
                    : "Pengingat survei hanya bisa dikirim pembuat acara."}
                </p>
              )}
            </section>
          )}
        </aside>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/ruang-kerja/tugas/${id}`}
          className={buttonVariants({
            variant: "secondary",
            className: "w-fit",
          })}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Kembali ke Pantau Progres
        </Link>
        <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          Setiap kriteria berbobot sama. Penilaian guru tidak menghambat
          pembukaan milestone berikutnya.
        </p>
      </div>
    </div>
  );
}
