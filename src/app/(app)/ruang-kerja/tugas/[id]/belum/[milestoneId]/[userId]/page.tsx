import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  ClipboardListIcon,
  FileClockIcon,
  InfoIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ReminderForm } from "@/app/(app)/ruang-kerja/tugas/[id]/_components/reminder-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAssessableEvent } from "@/lib/assessment";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Tugas belum dikumpulkan" };

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function UnsubmittedTaskPage({
  params,
}: PageProps<"/ruang-kerja/tugas/[id]/belum/[milestoneId]/[userId]">) {
  const { id, milestoneId, userId } = await params;
  const { event, isOwner } = await requireAssessableEvent(id);

  const [milestone, enrollment, existingSubmission, allEnrollments] =
    await Promise.all([
      db.milestone.findFirst({
        where: { id: milestoneId, eventId: id },
        include: {
          rubric: {
            include: { criteria: { orderBy: { order: "asc" } } },
          },
          survey: { select: { id: true } },
        },
      }),
      db.enrollment.findUnique({
        where: { eventId_userId: { eventId: id, userId } },
        include: {
          user: { select: { id: true, name: true, email: true } },
          team: { select: { id: true, name: true } },
        },
      }),
      db.submission.findFirst({
        where: { milestoneId, userId },
        orderBy: { version: "desc" },
        select: { id: true },
      }),
      db.enrollment.findMany({
        where: { eventId: id },
        orderBy: { user: { name: "asc" } },
        select: {
          userId: true,
          user: {
            select: {
              submissions: {
                where: { milestoneId },
                orderBy: { version: "desc" },
                take: 1,
                select: { id: true },
              },
            },
          },
        },
      }),
    ]);

  if (!milestone || !enrollment) notFound();
  if (existingSubmission) {
    redirect(`/ruang-kerja/tugas/${id}/nilai/${existingSubmission.id}`);
  }

  const currentIdx = allEnrollments.findIndex((e) => e.userId === userId);
  const nextEnrollment =
    allEnrollments.length > 1 && currentIdx >= 0
      ? allEnrollments[(currentIdx + 1) % allEnrollments.length]
      : null;
  const nextHref = nextEnrollment
    ? nextEnrollment.user.submissions[0]
      ? `/ruang-kerja/tugas/${id}/nilai/${nextEnrollment.user.submissions[0].id}`
      : `/ruang-kerja/tugas/${id}/belum/${milestoneId}/${nextEnrollment.userId}`
    : null;

  const firstName =
    enrollment.user.name.split(/\s+/)[0] ?? enrollment.user.name;
  const dueText = milestone.dueAt
    ? `${formatDateTime(milestone.dueAt)} WIB`
    : "tenggat yang ditentukan";
  const defaultMessage = `Halo ${firstName}, tugas Milestone ${milestone.order} — ${milestone.title} belum dikumpulkan. Silakan kirim hasil pekerjaan melalui ruang kerja acara sebelum ${dueText}.`;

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
        / Penilaian
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-display text-foreground">
            Tugas belum dikumpulkan
          </h1>
          <p className="text-small text-muted-foreground">
            Pantau tenggat dan kirim pengingat melalui notifikasi peserta.
          </p>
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
            {initials(enrollment.user.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-h2 text-foreground">{enrollment.user.name}</h2>
            <p className="text-small text-label">
              {enrollment.team ? `${enrollment.team.name} | ` : "Peserta | "}
              {event.title}
            </p>
            <p className="text-caption text-muted-foreground">
              Milestone {milestone.order} | {milestone.title}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <Badge tone="danger" size="sm" className="w-fit">
            Belum ada pengumpulan
          </Badge>
          {milestone.dueAt && (
            <span className="text-caption text-label">
              Tenggat {formatDateTime(milestone.dueAt)} WIB
            </span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <FileClockIcon aria-hidden="true" className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="text-h3 text-foreground">
                  Belum ada tugas untuk diperiksa
                </h2>
                <p className="text-small text-muted-foreground">
                  {firstName} belum mengirim pekerjaan untuk milestone{" "}
                  {milestone.order}. Berkas dan riwayat pengumpulan akan muncul
                  di sini setelah tugas dikirim.
                </p>
                <span className="text-caption text-subtle">
                  0 pengumpulan | Belum ada versi tugas
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-small-strong text-foreground">
                  {milestone.title}
                </h3>
                {milestone.dueAt && (
                  <span className="inline-flex items-center gap-1.5 text-caption text-muted-foreground">
                    <CalendarClockIcon
                      aria-hidden="true"
                      className="size-3.5"
                    />
                    {formatDateTime(milestone.dueAt)} WIB
                  </span>
                )}
              </div>
              {milestone.instructions && (
                <p className="text-small whitespace-pre-line text-label">
                  {milestone.instructions}
                </p>
              )}
            </div>
          </section>

          {isOwner ? (
            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-h3 text-foreground">
                  Kirim pengingat tugas
                </h2>
                <p className="text-small text-muted-foreground">
                  Sampaikan pengingat tenggat langsung ke panel notifikasi{" "}
                  {firstName}.
                </p>
              </div>
              <ReminderForm
                kind="task"
                eventId={id}
                milestoneId={milestone.id}
                milestoneOrder={milestone.order}
                userId={enrollment.user.id}
                participantFirstName={firstName}
                defaultMessage={defaultMessage}
              />
            </section>
          ) : (
            <p className="rounded-xl border border-border bg-muted px-4 py-3 text-small text-label">
              Pengingat tugas hanya bisa dikirim pembuat acara.
            </p>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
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
                  Guru dapat memberi skor setelah peserta mengumpulkan tugas.
                  Belum ada nilai yang diterbitkan untuk milestone ini.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted px-4 py-3">
              <span className="text-small text-label">Nilai milestone</span>
              <span className="text-h2 text-muted-foreground">—</span>
            </div>
            {milestone.rubric && (
              <div className="flex flex-col gap-2">
                <span className="text-small-strong text-foreground">
                  {milestone.rubric.title}
                </span>
                <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                  {milestone.rubric.criteria.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-small"
                    >
                      <span className="text-label">{c.name}</span>
                      <span className="shrink-0 text-caption text-muted-foreground">
                        1–5
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-caption text-muted-foreground">
                  Skor belum dapat dipilih. Permintaan revisi tersedia setelah
                  ada tugas untuk diperiksa.
                </p>
              </div>
            )}
          </section>

          {milestone.survey && (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-h3 text-foreground">Survei belum tersedia</h2>
              <p className="text-small text-muted-foreground">
                Survei milestone {milestone.order} terbuka setelah {firstName}{" "}
                mengumpulkan tugas. Kondisi ini belum memerlukan pengingat
                survei.
              </p>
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
