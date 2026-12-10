import { ArrowLeftIcon, HistoryIcon, LockIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { param } from "@/app/(app)/_components/href";
import {
  SubmissionPreview,
  type PreviewVersion,
} from "@/app/(app)/ruang-kerja/tugas/[id]/_components/submission-preview";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireOwnAssessableEvent } from "@/lib/assessment";
import { db } from "@/lib/db";
import { kkmStatusLabel, loadEventResults } from "@/lib/event-results";
import { formatDate, formatDateTime, formatScore } from "@/lib/format";
import {
  filesOfSubmission,
  parseRevisionFocusPoints,
} from "@/lib/submission-helpers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Detail karya peserta" };

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function WorkDetailPage({
  params,
  searchParams,
}: PageProps<"/ruang-kerja/galeri/[id]/[userId]">) {
  const { id, userId } = await params;
  const sp = await searchParams;
  const { event } = await requireOwnAssessableEvent(id);
  const { milestones, rows } = await loadEventResults(id, event.kkm);
  const row = rows.find((r) => r.userId === userId);
  if (!row || milestones.length === 0) notFound();

  const requestedOrder = Number(param(sp, "m"));
  const activeCell =
    row.cells.find((c) => c.milestone.order === requestedOrder) ??
    row.cells.find((c) => c.latest) ??
    row.cells[0]!;

  const versions = await db.submission.findMany({
    where: { milestoneId: activeCell.milestone.id, userId },
    orderBy: { version: "desc" },
    include: {
      file: { select: { id: true, name: true, size: true, contentType: true } },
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
    },
  });

  const latest = versions[0] ?? null;
  const previous = versions[1] ?? null;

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

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/ruang-kerja/galeri" className="hover:text-foreground">
          Galeri Karya
        </Link>{" "}
        /{" "}
        <Link
          href={`/ruang-kerja/galeri/${id}`}
          className="hover:text-foreground"
        >
          {event.title}
        </Link>{" "}
        / {row.name}
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-display text-foreground">Detail karya peserta</h1>
          <p className="text-small text-muted-foreground">
            {event.title} | {row.name}
          </p>
        </div>
        <Badge tone="neutral" className="w-fit shrink-0">
          <LockIcon aria-hidden="true" />
          Hanya baca
        </Badge>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-500 text-body-strong text-inverse">
            {initials(row.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-h2 text-foreground">{row.name}</h2>
            <p className="text-small text-muted-foreground">{row.email}</p>
            <p className="text-caption text-label">
              {event.title}
              {event.startsAt && event.endsAt
                ? ` | ${formatDate(event.startsAt)} – ${formatDate(event.endsAt)}`
                : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary" size="sm">
            {row.submitted} dari {milestones.length} milestone selesai
          </Badge>
          {row.final !== null && (
            <Badge
              tone={row.kkmStatus === "lulus" ? "success" : "danger"}
              size="sm"
            >
              Nilai akhir {formatScore(row.final)} |{" "}
              {kkmStatusLabel[row.kkmStatus]}
            </Badge>
          )}
          {row.certificate && (
            <Link
              href={`/sertifikat/${row.certificate}`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Sertifikat
            </Link>
          )}
        </div>
      </section>

      <nav
        aria-label="Pilih milestone karya"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        {row.cells.map((c) => {
          const active = c.milestone.id === activeCell.milestone.id;
          return (
            <Link
              key={c.milestone.id}
              href={`/ruang-kerja/galeri/${id}/${userId}?m=${c.milestone.order}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors",
                active
                  ? "border-primary-500 bg-primary-50 shadow-xs"
                  : "border-border bg-card hover:bg-muted/50",
              )}
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-overline text-primary-600 uppercase">
                  Milestone {String(c.milestone.order).padStart(2, "0")}
                </span>
                <span className="truncate text-small-strong text-foreground">
                  {c.milestone.title}
                </span>
                <span className="text-caption text-muted-foreground">
                  {c.latest?.grade
                    ? "Sudah dinilai"
                    : c.latest
                      ? c.latest.status === "REVISION_REQUESTED"
                        ? "Revisi"
                        : "Menunggu dinilai"
                      : "Belum kumpul"}
                </span>
              </div>
              <span className="shrink-0 text-h2 text-foreground">
                {c.latest?.grade ? formatScore(c.latest.grade.score) : "—"}
              </span>
            </Link>
          );
        })}
      </nav>

      {latest ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <SubmissionPreview
            key={latest.id}
            latest={toPreview(latest)}
            previous={previous ? toPreview(previous) : null}
          />
          <aside className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-h3 text-foreground">Ringkasan penilaian</h2>
                <Badge
                  tone={
                    latest.grade
                      ? "success"
                      : latest.status === "REVISION_REQUESTED"
                        ? "warning"
                        : "neutral"
                  }
                  size="sm"
                >
                  {latest.grade
                    ? "Sudah dinilai"
                    : latest.status === "REVISION_REQUESTED"
                      ? "Revisi"
                      : "Menunggu dinilai"}
                </Badge>
              </div>
              {latest.grade ? (
                <>
                  <div className="flex items-baseline justify-between rounded-xl bg-muted px-4 py-3">
                    <span className="text-small text-label">
                      Nilai milestone
                    </span>
                    <span className="text-stat text-primary-600">
                      {formatScore(latest.grade.score)}
                    </span>
                  </div>
                  <p className="text-caption text-muted-foreground">
                    Dinilai oleh {latest.grade.grader.name} pada{" "}
                    {formatDate(latest.grade.gradedAt)}.
                  </p>
                </>
              ) : (
                <p className="text-small text-muted-foreground">
                  Belum ada nilai diterbitkan untuk milestone ini. Untuk menilai
                  atau memberi revisi, buka Pantau Progres.
                </p>
              )}
              <Link
                href={`/ruang-kerja/tugas/${id}/nilai/${latest.id}`}
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "w-fit",
                })}
              >
                Buka di Penilaian
              </Link>
            </section>

            {versions.length > 1 && (
              <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center gap-2">
                  <HistoryIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  <h2 className="text-h3 text-foreground">Riwayat versi</h2>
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
                        {idx === 0 ? "Versi terbaru" : "Versi sebelumnya"}
                        {v.grade
                          ? ` | Nilai ${formatScore(v.grade.score)}`
                          : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </aside>
        </div>
      ) : (
        <section className="rounded-2xl border border-border bg-card p-6 text-small text-muted-foreground">
          {row.name} belum mengumpulkan tugas untuk Milestone{" "}
          {activeCell.milestone.order} | {activeCell.milestone.title}.
        </section>
      )}

      <Link
        href={`/ruang-kerja/galeri/${id}`}
        className={buttonVariants({ variant: "secondary", className: "w-fit" })}
      >
        <ArrowLeftIcon aria-hidden="true" />
        Kembali ke Galeri Acara
      </Link>
    </div>
  );
}
