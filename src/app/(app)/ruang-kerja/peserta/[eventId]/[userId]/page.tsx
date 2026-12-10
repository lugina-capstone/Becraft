import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CircleDashedIcon,
  InfoIcon,
  LockIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { param } from "@/app/(app)/_components/href";
import { ParticipantReviewPanel } from "@/app/(app)/ruang-kerja/peserta/[eventId]/[userId]/_components/participant-review-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireOwnAssessableEvent } from "@/lib/assessment";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Detail data peserta" };

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function formatInstrument(value: number) {
  return value.toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export default async function ParticipantDetailPage({
  params,
  searchParams,
}: PageProps<"/ruang-kerja/peserta/[eventId]/[userId]">) {
  const { eventId, userId } = await params;
  const sp = await searchParams;
  const { event } = await requireOwnAssessableEvent(eventId);

  const [enrollment, milestones, reviews] = await Promise.all([
    db.enrollment.findUnique({
      where: { eventId_userId: { eventId, userId } },
      include: {
        user: { select: { id: true, name: true, email: true } },
        team: { select: { name: true } },
      },
    }),
    db.milestone.findMany({
      where: { eventId },
      orderBy: { order: "asc" },
      include: {
        submissions: {
          where: { userId },
          orderBy: { version: "desc" },
          take: 1,
          select: { id: true, submittedAt: true },
        },
        survey: {
          include: {
            questions: { orderBy: { order: "asc" } },
            responses: {
              where: { userId },
              include: { answers: true },
              take: 1,
            },
          },
        },
      },
    }),
    db.participantMilestoneReview.findMany({
      where: { userId, milestone: { eventId } },
      include: { reviewedBy: { select: { name: true } } },
    }),
  ]);

  if (!enrollment || milestones.length === 0) notFound();

  const reviewByMilestone = new Map(reviews.map((r) => [r.milestoneId, r]));

  const summaries = milestones.map((m) => {
    const response = m.survey?.responses[0] ?? null;
    const ratingIds = new Set(
      m.survey?.questions.filter((q) => q.type === "RATING").map((q) => q.id) ??
        [],
    );
    const ratings =
      response?.answers
        .filter((a) => ratingIds.has(a.questionId))
        .map((a) => Number(a.value))
        .filter((v) => Number.isFinite(v)) ?? [];
    const instrument =
      ratings.length === 0
        ? null
        : Math.round(
            (ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10,
          ) / 10;
    const textQuestion = m.survey?.questions.find((q) => q.type === "TEXT");
    const reflection = textQuestion
      ? (response?.answers.find((a) => a.questionId === textQuestion.id)
          ?.value ?? null)
      : null;
    return {
      milestone: m,
      submission: m.submissions[0] ?? null,
      response,
      instrument,
      reflection,
      review: reviewByMilestone.get(m.id) ?? null,
    };
  });

  const requestedOrder = Number(param(sp, "m"));
  const fromOrder = param(sp, "fromM");
  const active =
    summaries.find((s) => s.milestone.order === requestedOrder) ??
    summaries[0]!;

  const submittedCount = summaries.filter((s) => s.submission).length;
  const responseCount = summaries.filter((s) => s.response).length;
  const backHref = fromOrder
    ? `/ruang-kerja/peserta?acara=${eventId}&milestone=${fromOrder}`
    : `/ruang-kerja/peserta?acara=${eventId}`;

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/ruang-kerja/peserta" className="hover:text-foreground">
          Peserta Acara
        </Link>{" "}
        /{" "}
        <Link href={backHref} className="hover:text-foreground">
          {event.title}
        </Link>{" "}
        / Milestone {active.milestone.order} / {enrollment.user.name}
      </nav>

      <div className="flex flex-col gap-1">
        <h1 className="text-display text-foreground">Detail data peserta</h1>
        <p className="text-small text-muted-foreground">
          {event.title} | Milestone {active.milestone.order} —{" "}
          {active.milestone.title} | {enrollment.user.name}
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-500 text-body-strong text-inverse">
            {initials(enrollment.user.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-h2 text-foreground">{enrollment.user.name}</h2>
            <p className="text-small text-muted-foreground">
              {enrollment.user.email}
            </p>
            <p className="text-caption text-label">
              {enrollment.team ? `${enrollment.team.name} | ` : "Peserta | "}
              {event.title}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="primary" size="sm">
            {submittedCount} dari {milestones.length} milestone selesai
          </Badge>
          <Badge tone="neutral" size="sm">
            {responseCount} respons survei terkirim
          </Badge>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h3 text-foreground">Ringkasan survei peserta</h2>
          <Badge tone="neutral" size="sm">
            <LockIcon aria-hidden="true" />
            Hanya baca
          </Badge>
        </div>
        <nav
          aria-label="Pilih milestone respons survei"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {summaries.map((s) => {
            const isActive = s.milestone.id === active.milestone.id;
            return (
              <Link
                key={s.milestone.id}
                href={`/ruang-kerja/peserta/${eventId}/${userId}?m=${s.milestone.order}${fromOrder ? `&fromM=${fromOrder}` : ""}`}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors",
                  isActive
                    ? "border-primary-500 bg-primary-50 shadow-xs"
                    : "border-border bg-card hover:bg-muted/50",
                )}
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-overline text-primary-600 uppercase">
                      Milestone {s.milestone.order}
                    </span>
                    {s.review?.reviewedAt && (
                      <CheckCircle2Icon
                        aria-label="Sudah ditinjau"
                        className="size-3.5 text-success-600"
                      />
                    )}
                  </div>
                  <span className="truncate text-small-strong text-foreground">
                    {s.milestone.title}
                  </span>
                </div>
                <span className="shrink-0 text-body-strong text-foreground">
                  {s.instrument === null
                    ? "—"
                    : `${formatInstrument(s.instrument)} / 5`}
                </span>
              </Link>
            );
          })}
        </nav>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-h3 text-foreground">
                Milestone {active.milestone.order} | {active.milestone.title}
              </h2>
              <p className="text-caption text-muted-foreground">
                {active.milestone.survey?.title ?? "Survei pembelajaran"}
              </p>
            </div>
            <Badge tone={active.response ? "success" : "neutral"} size="sm">
              {active.response
                ? `Terkirim | ${formatDateTime(active.response.submittedAt)} WIB`
                : active.milestone.survey
                  ? "Belum diisi"
                  : "Tanpa survei"}
            </Badge>
          </div>

          <div className="flex flex-col gap-1 rounded-xl bg-muted/60 p-4">
            <span className="text-caption text-muted-foreground">
              Skor instrumen survei
            </span>
            <span className="text-stat text-foreground">
              {active.instrument === null
                ? "—"
                : `${formatInstrument(active.instrument)} / 5`}
            </span>
            <span className="text-caption text-muted-foreground">
              Ringkasan survei pembelajaran, bukan nilai tugas peserta.
            </span>
          </div>

          {active.reflection && (
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/30 p-4">
              <span className="text-caption-strong text-muted-foreground">
                Refleksi peserta
              </span>
              <p className="text-small text-foreground italic">
                “{active.reflection}”
              </p>
            </div>
          )}

          {active.milestone.survey && active.response ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-small-strong text-foreground">
                Detail respons survei
              </h3>
              <dl className="flex flex-col divide-y divide-border rounded-xl border border-border px-4">
                {active.milestone.survey.questions.map((q) => {
                  const answer = active.response!.answers.find(
                    (a) => a.questionId === q.id,
                  )?.value;
                  return (
                    <div key={q.id} className="flex flex-col gap-1 py-3">
                      <dt className="text-caption text-muted-foreground">
                        {q.order}. {q.text}
                      </dt>
                      <dd className="text-small-strong text-foreground">
                        {answer ?? "—"}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ) : (
            <p className="text-small text-muted-foreground">
              {active.milestone.survey
                ? "Peserta belum mengirim respons survei untuk milestone ini."
                : "Milestone ini tidak memiliki survei."}
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <h3 className="text-small-strong text-foreground">
              Kelengkapan milestone
            </h3>
            <ul className="flex flex-col gap-1.5 text-small">
              <li className="flex items-center gap-2 text-label">
                {active.submission ? (
                  <CheckCircle2Icon
                    aria-hidden="true"
                    className="size-4 text-success-600"
                  />
                ) : (
                  <CircleDashedIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                )}
                {active.submission
                  ? `Tugas milestone ${active.milestone.order} sudah dikumpulkan`
                  : `Tugas milestone ${active.milestone.order} belum dikumpulkan`}
              </li>
              {active.milestone.survey && (
                <li className="flex items-center gap-2 text-label">
                  {active.response ? (
                    <CheckCircle2Icon
                      aria-hidden="true"
                      className="size-4 text-success-600"
                    />
                  ) : (
                    <CircleDashedIcon
                      aria-hidden="true"
                      className="size-4 text-muted-foreground"
                    />
                  )}
                  {active.response
                    ? `Survei milestone ${active.milestone.order} sudah dikirim`
                    : `Survei milestone ${active.milestone.order} belum diisi`}
                </li>
              )}
            </ul>
            {active.submission && (
              <Link
                href={`/ruang-kerja/tugas/${eventId}/nilai/${active.submission.id}`}
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "mt-1 w-fit",
                })}
              >
                Buka penilaian tugas
              </Link>
            )}
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <ParticipantReviewPanel
            key={active.milestone.id}
            eventId={eventId}
            milestoneId={active.milestone.id}
            milestoneOrder={active.milestone.order}
            userId={userId}
            initialReviewed={Boolean(active.review?.reviewedAt)}
            initialReviewedLabel={
              active.review?.reviewedAt
                ? `${formatDateTime(active.review.reviewedAt)} WIB${active.review.reviewedBy ? ` | ${active.review.reviewedBy.name}` : ""}`
                : null
            }
            initialNote={active.review?.internalNote ?? ""}
          />
          <p className="flex items-start gap-2 text-caption text-muted-foreground">
            <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Jawaban peserta ditampilkan sebagai data hanya-baca. Catatan guru
            disimpan terpisah dari respons survei.
          </p>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={backHref}
          className={buttonVariants({
            variant: "secondary",
            className: "w-fit",
          })}
        >
          <ArrowLeftIcon aria-hidden="true" />
          {fromOrder
            ? `Kembali ke daftar Milestone ${fromOrder}`
            : "Kembali ke daftar Peserta Acara"}
        </Link>
        {fromOrder && (
          <span className="text-caption text-muted-foreground">
            {event.title} | Filter Milestone {fromOrder} dipertahankan
          </span>
        )}
      </div>
    </div>
  );
}
