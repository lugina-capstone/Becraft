import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  ClipboardListIcon,
  FileClockIcon,
  HistoryIcon,
  InfoIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { param } from "@/app/(app)/_components/href";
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
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Penilaian kelompok" };

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function TeamGradingPage({
  params,
  searchParams,
}: PageProps<"/ruang-kerja/tugas/[id]/kelompok/[teamId]">) {
  const { id, teamId } = await params;
  const sp = await searchParams;
  const { event, user, isOwner } = await requireAssessableEvent(id);

  const [team, allTeams, milestones] = await Promise.all([
    db.team.findFirst({
      where: { id: teamId, eventId: id },
      include: {
        leader: { select: { id: true, name: true } },
        members: {
          orderBy: { user: { name: "asc" } },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    }),
    db.team.findMany({
      where: { eventId: id },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.milestone.findMany({
      where: { eventId: id },
      orderBy: { order: "asc" },
      include: {
        rubric: {
          include: { criteria: { orderBy: { order: "asc" } } },
        },
        survey: {
          include: { questions: { orderBy: { order: "asc" } } },
        },
      },
    }),
  ]);

  if (!team || milestones.length === 0) notFound();

  const requestedOrder = Number(param(sp, "m"));
  const milestone =
    milestones.find((m) => m.order === requestedOrder) ?? milestones[0]!;
  const nextMilestone =
    milestones.find((m) => m.order === milestone.order + 1) ?? null;

  // Urutkan anggota: ketua tim di paling awal, lalu abjad nama.
  const orderedMembers = [...team.members].sort((a, b) => {
    if (a.userId === team.leaderId) return -1;
    if (b.userId === team.leaderId) return 1;
    return a.user.name.localeCompare(b.user.name, "id");
  });
  const memberIds = orderedMembers.map((m) => m.userId);

  const [allSubmissions, surveyResponses] = await Promise.all([
    db.submission.findMany({
      where: { milestoneId: milestone.id, userId: { in: memberIds } },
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
      ? db.surveyResponse.findMany({
          where: { surveyId: milestone.survey.id, userId: { in: memberIds } },
          include: { answers: true },
        })
      : Promise.resolve([]),
  ]);

  const submissionsByUser = new Map<string, typeof allSubmissions>();
  for (const sub of allSubmissions) {
    const list = submissionsByUser.get(sub.userId) ?? [];
    list.push(sub);
    submissionsByUser.set(sub.userId, list);
  }
  const surveyByUser = new Map(surveyResponses.map((r) => [r.userId, r]));

  const memberSummaries = orderedMembers.map((member) => {
    const versions = submissionsByUser.get(member.userId) ?? [];
    const latest = versions[0] ?? null;
    const isOverdue =
      latest?.status === "REVISION_REQUESTED" &&
      isRevisionOverdue(latest.revisionRequest?.dueAt);
    const statusLabel = !latest
      ? "Belum mengumpulkan"
      : latest.status === "GRADED"
        ? "Sudah dinilai"
        : isOverdue
          ? "Batas revisi lewat"
          : latest.status === "REVISION_REQUESTED"
            ? "Revisi"
            : latest.version > 1
              ? "Revisi masuk"
              : "Dikumpulkan";
    const statusTone: "primary" | "success" | "warning" | "danger" | "neutral" =
      !latest
        ? "neutral"
        : latest.status === "GRADED"
          ? "success"
          : isOverdue
            ? "danger"
            : latest.status === "REVISION_REQUESTED"
              ? "warning"
              : "primary";
    return {
      member,
      isLeader: member.userId === team.leaderId,
      versions,
      latest,
      needsReview: Boolean(latest && awaitsReview(latest)),
      statusLabel,
      statusTone,
    };
  });

  const requestedMemberId = param(sp, "anggota");
  const activeSummary =
    memberSummaries.find((m) => m.member.userId === requestedMemberId) ??
    memberSummaries.find((m) => m.needsReview) ??
    memberSummaries[0];

  if (!activeSummary) notFound();

  const teamIdx = allTeams.findIndex((t) => t.id === team.id);
  const nextTeam =
    allTeams.length > 1 && teamIdx >= 0
      ? allTeams[(teamIdx + 1) % allTeams.length]
      : null;

  const { member, versions, latest } = activeSummary;
  const previous = versions[1] ?? null;
  const gradeDraft = latest?.gradeDrafts[0] ?? null;
  const survey = surveyByUser.get(member.userId) ?? null;
  const firstName = member.user.name.split(/\s+/)[0] ?? member.user.name;
  const certificate = await db.certificate.findFirst({
    where: { enrollment: { eventId: id, userId: member.userId } },
    select: { number: true },
  });
  const revisionOverdue =
    latest?.status === "REVISION_REQUESTED" &&
    isRevisionOverdue(latest.revisionRequest?.dueAt);
  const latestRevisionFocuses = latest?.revisionRequest
    ? parseRevisionFocusPoints(latest.revisionRequest.focusPoints)
    : [];
  const prevRevisionRequest = previous?.revisionRequest ?? null;
  const prevRevisionFocuses = prevRevisionRequest
    ? parseRevisionFocusPoints(prevRevisionRequest.focusPoints)
    : [];
  const canGrade =
    Boolean(latest) &&
    (latest!.status === "SUBMITTED" || revisionOverdue) &&
    Boolean(milestone.rubric);
  const surveyPending = Boolean(latest && milestone.survey && !survey);
  const isRevisedIncoming = Boolean(
    latest && latest.version > 1 && latest.status === "SUBMITTED",
  );

  function toPreview(v: (typeof allSubmissions)[number]): PreviewVersion {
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

  const dueText = milestone.dueAt
    ? `${formatDateTime(milestone.dueAt)} WIB`
    : "tenggat yang ditentukan";
  const taskReminderMessage = `Halo ${firstName}, tugas Milestone ${milestone.order} — ${milestone.title} belum dikumpulkan. Silakan kirim hasil pekerjaan melalui ruang kerja acara sebelum ${dueText}.`;
  const surveyReminderMessage = `Halo ${firstName}, silakan isi survei milestone ${milestone.order}${nextMilestone ? ` untuk membuka milestone ${nextMilestone.order}` : ""}. Tugas Anda sudah dikumpulkan.`;

  const BASE = `/ruang-kerja/tugas/${id}/kelompok/${team.id}`;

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
        /{" "}
        <Link
          href={`/ruang-kerja/tugas/${id}`}
          className="hover:text-foreground"
        >
          Pantau Progres
        </Link>{" "}
        / {team.name}
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-display text-foreground">Penilaian kelompok</h1>
          <p className="text-small text-muted-foreground">
            Pilih anggota, tinjau pengumpulannya, lalu beri nilai rubrik untuk
            masing-masing anggota.
          </p>
        </div>
        {nextTeam && (
          <Link
            href={`/ruang-kerja/tugas/${id}/kelompok/${nextTeam.id}?m=${milestone.order}`}
            className={buttonVariants({
              variant: "secondary",
              size: "sm",
              className: "w-fit shrink-0",
            })}
          >
            Kelompok berikutnya
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        )}
      </div>

      <section className="flex flex-col gap-4 rounded-2xl bg-primary-50 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-500 text-body-strong text-inverse">
              {initials(team.leader.name)}
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="text-h2 text-foreground">{team.name}</h2>
              <p className="text-small text-label">
                {orderedMembers.length} anggota | {event.title}
              </p>
              <p className="text-caption text-muted-foreground">
                Milestone {milestone.order} | {milestone.title}
              </p>
            </div>
          </div>
          {milestones.length > 1 && (
            <nav
              aria-label="Pilih milestone"
              className="flex flex-wrap items-center gap-1.5"
            >
              {milestones.map((m) => {
                const active = m.id === milestone.id;
                return (
                  <Link
                    key={m.id}
                    href={`${BASE}?m=${m.order}&anggota=${member.userId}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-caption-strong transition-colors",
                      active
                        ? "border-primary-500 bg-primary-500 text-inverse"
                        : "border-border bg-card text-label hover:bg-muted",
                    )}
                  >
                    M{m.order} | {m.title}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-primary-200/70 pt-4">
          <span className="text-caption-strong text-label">
            Anggota kelompok | pilih untuk menilai pengumpulannya
          </span>
          <div className="flex flex-wrap gap-2">
            {memberSummaries.map((item) => {
              const active = item.member.userId === member.userId;
              return (
                <Link
                  key={item.member.userId}
                  href={`${BASE}?m=${milestone.order}&anggota=${item.member.userId}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-small transition-colors",
                    active
                      ? "border-primary-500 bg-card text-foreground shadow-xs ring-2 ring-primary-200"
                      : "border-border bg-card/70 text-label hover:bg-card",
                  )}
                >
                  <span className="font-medium">
                    {item.member.user.name}
                    {item.isLeader ? " (Ketua)" : ""}
                  </span>
                  <Badge tone={item.statusTone} size="sm">
                    {item.statusLabel}
                  </Badge>
                </Link>
              );
            })}
          </div>
          {certificate && (
            <Link
              href={`/sertifikat/${encodeURIComponent(certificate.number)}`}
              className="w-fit text-caption text-primary-600 hover:underline"
            >
              Lihat sertifikat {firstName}
            </Link>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3 text-small">
        <span className="text-label">
          {latest ? (
            <>
              <CheckCircle2Icon
                aria-hidden="true"
                className="mr-1.5 inline size-4 text-success-500"
              />
              {member.user.name} mengumpulkan versi {latest.version} pada{" "}
              {formatDateTime(latest.submittedAt)} WIB
            </>
          ) : (
            <>
              <FileClockIcon
                aria-hidden="true"
                className="mr-1.5 inline size-4 text-muted-foreground"
              />
              {member.user.name} belum mengumpulkan tugas untuk Milestone{" "}
              {milestone.order}
            </>
          )}
        </span>
        {milestone.dueAt && (
          <span className="inline-flex items-center gap-1.5 text-caption text-muted-foreground">
            <CalendarClockIcon aria-hidden="true" className="size-3.5" />
            Tenggat {formatDateTime(milestone.dueAt)} WIB
          </span>
        )}
      </div>

      {latest ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col gap-6">
            {isRevisedIncoming && (
              <section className="flex flex-col gap-1.5 rounded-2xl border border-primary-200 bg-primary-50 p-5">
                <Badge tone="primary" size="sm" className="w-fit">
                  Revisi versi {latest.version} diterima
                </Badge>
                <h2 className="text-h3 text-foreground">
                  {firstName} telah mengirim perbaikan
                </h2>
                <p className="text-small text-label">
                  Versi {latest.version} | {formatDateTime(latest.submittedAt)}{" "}
                  WIB. Cocokkan pembaruan dengan arahan revisi sebelum mengirim
                  nilai terbaru.
                </p>
              </section>
            )}

            {latest.status === "REVISION_REQUESTED" && (
              <section className="flex flex-col gap-3 rounded-2xl border border-warning-200 bg-warning-50 p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={revisionOverdue ? "danger" : "warning"}
                    className="w-fit"
                  >
                    {revisionOverdue ? "Batas revisi terlewat" : "Revisi"}
                  </Badge>
                  {latest.revisionRequest?.dueAt && (
                    <span className="text-caption text-muted-foreground">
                      Batas revisi:{" "}
                      {formatDateTime(latest.revisionRequest.dueAt)} WIB
                    </span>
                  )}
                </div>
                <h2 className="text-h3 text-foreground">
                  {revisionOverdue
                    ? `${firstName} tidak mengirim revisi tepat waktu`
                    : `Menunggu unggah ulang ${firstName}`}
                </h2>
                {latest.revisionRequest && (
                  <p className="text-caption text-muted-foreground">
                    Revisi diminta oleh{" "}
                    {latest.revisionRequest.requestedBy.name}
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
              </section>
            )}

            <SubmissionPreview
              key={latest.id}
              latest={toPreview(latest)}
              previous={previous ? toPreview(previous) : null}
            />

            {surveyPending && isOwner && (
              <section className="flex flex-col gap-4 rounded-2xl border border-warning-200 bg-warning-50/70 p-5 sm:p-6">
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
                      Tugas sudah diterima dan dapat dinilai. Survei diperlukan
                      agar {firstName} dapat melanjutkan tahap berikutnya.
                    </p>
                  </div>
                </div>
                <ReminderForm
                  kind="survey"
                  eventId={id}
                  milestoneId={milestone.id}
                  milestoneOrder={milestone.order}
                  userId={member.userId}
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
                key={latest.id}
                submissionId={latest.id}
                participantName={member.user.name}
                milestoneLabel={`Milestone ${milestone.order} | ${milestone.title}`}
                heading={`Lembar penilaian | ${member.user.name}`}
                kkm={event.kkm}
                canRequestRevision={
                  latest.status === "SUBMITTED" &&
                  eventPhase(event) === "ongoing"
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
                  Nilai | {member.user.name}
                </h2>
                <p className="text-small text-muted-foreground">
                  {latest.grade
                    ? `Versi ${latest.version} sudah dinilai: ${formatScore(latest.grade.score)} / 100.`
                    : "Nilai ditetapkan setelah anggota mengirim revisi dan diperiksa ulang."}
                </p>
              </section>
            )}

            {prevRevisionRequest && (
              <section className="flex flex-col gap-2 rounded-2xl border border-warning-200 bg-warning-50/70 p-5">
                <h2 className="text-h3 text-foreground">
                  Arahan revisi sebelumnya
                </h2>
                <p className="text-small whitespace-pre-line text-label">
                  {prevRevisionRequest.note}
                </p>
                {prevRevisionFocuses.length > 0 && (
                  <ol className="flex flex-col gap-1 pl-4 text-caption text-label">
                    {prevRevisionFocuses.map((fp, idx) => (
                      <li key={idx} className="list-decimal">
                        {fp.title}
                        {fp.detail ? ` — ${fp.detail}` : ""}
                      </li>
                    ))}
                  </ol>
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
                  <h2 className="text-h3 text-foreground">
                    Riwayat pengumpulan
                  </h2>
                </div>
                <ol className="flex flex-col divide-y divide-border">
                  {versions.map((v, idx) => (
                    <li
                      key={v.id}
                      className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0"
                    >
                      <span className="text-small-strong text-foreground">
                        Versi {v.version} | {formatDateTime(v.submittedAt)} WIB
                      </span>
                      <span className="text-caption text-muted-foreground">
                        {idx === 0
                          ? v.grade
                            ? `Nilai ${formatScore(v.grade.score)} | Terbaru`
                            : "Pengiriman terbaru"
                          : "Riwayat versi sebelumnya"}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h2 className="text-h3 text-foreground">
                Belum ada tugas untuk diperiksa
              </h2>
              <p className="text-small text-muted-foreground">
                {firstName} belum mengirim pekerjaan untuk Milestone{" "}
                {milestone.order}. Setiap anggota kelompok dinilai berdasarkan
                pengumpulannya masing-masing.
              </p>
            </section>
            {isOwner && (
              <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
                <h2 className="text-h3 text-foreground">
                  Kirim pengingat tugas
                </h2>
                <ReminderForm
                  key={`task-${milestone.id}-${member.userId}`}
                  kind="task"
                  eventId={id}
                  milestoneId={milestone.id}
                  milestoneOrder={milestone.order}
                  userId={member.userId}
                  participantFirstName={firstName}
                  defaultMessage={taskReminderMessage}
                />
              </section>
            )}
          </div>
          <aside className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start gap-2.5">
                <ClipboardListIcon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                />
                <div className="flex flex-col gap-1">
                  <h2 className="text-h3 text-foreground">
                    Penilaian belum tersedia
                  </h2>
                  <p className="text-small text-muted-foreground">
                    Skor dapat dipilih setelah {firstName} mengumpulkan tugas.
                  </p>
                </div>
              </div>
              {milestone.rubric && (
                <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                  {milestone.rubric.criteria.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-small"
                    >
                      <span className="text-label">{c.name}</span>
                      <span className="text-caption text-muted-foreground">
                        1–5
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}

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
          Setiap anggota kelompok dinilai secara individual berdasarkan rubrik
          milestone.
        </p>
      </div>
    </div>
  );
}
