import {
  ArrowRightIcon,
  CalendarClockIcon,
  CircleCheckIcon,
  ClipboardCheckIcon,
  CompassIcon,
  EyeIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EVENT_STEPS, Stepper } from "@/components/ui/stepper";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { requireOwnEvent } from "@/lib/teacher-access";

export const metadata: Metadata = { title: "Acara diterbitkan" };

export default async function EventPublishedPage({
  params,
}: PageProps<"/ruang-kerja/acara/[id]/selesai">) {
  const { id } = await params;
  const { event } = await requireOwnEvent(id);
  if (event.status === "DRAFT") notFound();
  const [milestones, surveys, materials] = await Promise.all([
    db.milestone.count({ where: { eventId: id } }),
    db.survey.count({ where: { milestone: { eventId: id } } }),
    db.eventMaterial.count({ where: { eventId: id } }),
  ]);

  const period =
    event.startsAt && event.endsAt
      ? `${formatDate(event.startsAt)} – ${formatDate(event.endsAt)}`
      : "–";
  const learningSummary = [
    `${milestones} milestone`,
    `${surveys} survei`,
    ...(materials > 0 ? [`${materials} materi pendukung`] : []),
  ].join(" | ");
  const registrationSummary =
    event.participantType === "TEAM"
      ? `Acara tim | maks. ${event.maxTeamMembers ?? "–"} anggota per kelompok`
      : "Terbuka untuk pendaftaran mandiri";

  return (
    <div className="flex flex-col gap-6">
      <Stepper steps={EVENT_STEPS} current={EVENT_STEPS.length + 1} />

      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 py-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success-50 text-success-600">
            <CircleCheckIcon aria-hidden="true" className="size-8" />
          </span>
          <p className="text-overline text-primary-500 uppercase">
            Siap menjadi ruang berkarya
          </p>
          <h1 className="text-display text-foreground">
            Acara Anda berhasil diterbitkan.
          </h1>
          <p className="max-w-xl text-body text-muted-foreground">
            {event.title}
            {surveys > 0 ? " dan seluruh survei milestone" : ""} telah terbit.
            Peserta kini dapat menemukan acara di Jelajah.
          </p>
        </div>

        <section className="flex w-full flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-overline text-primary-500 uppercase">
                Becraft / Ruang Belajar
              </span>
              <h2 className="text-h2 break-words text-foreground">
                {event.title}
              </h2>
            </div>
            <Badge tone="success">Terbit</Badge>
          </div>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <dt className="text-caption text-muted-foreground">
                Periode acara
              </dt>
              <dd className="text-small-strong text-foreground">{period}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-caption text-muted-foreground">
                Rangkaian pembelajaran
              </dt>
              <dd className="text-small-strong text-foreground">
                {learningSummary}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-caption text-muted-foreground">
                Pendaftaran peserta
              </dt>
              <dd className="text-small-strong text-foreground">
                {registrationSummary}
              </dd>
            </div>
          </dl>
        </section>

        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Link
            href={`/ruang-kerja/acara/${id}`}
            className={buttonVariants({ variant: "secondary" })}
          >
            <EyeIcon aria-hidden="true" />
            Lihat detail acara
          </Link>
          <Link href={`/ruang-kerja/tugas/${id}`} className={buttonVariants()}>
            Buka pantau progres
            <ArrowRightIcon aria-hidden="true" />
          </Link>
          <Link
            href="/ruang-kerja/acara"
            className={buttonVariants({ variant: "ghost" })}
          >
            <CompassIcon aria-hidden="true" />
            Kembali ke Acara Saya
          </Link>
        </div>

        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
            <CalendarClockIcon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary-500"
            />
            <div className="flex flex-col gap-1">
              <h3 className="text-small-strong text-foreground">
                Milestone pertama mengikuti jadwal
              </h3>
              <p className="text-caption text-muted-foreground">
                {event.startsAt
                  ? `Dibuka ${formatDateTime(event.startsAt)} WIB. Sebelumnya, peserta dapat mendaftar dan menjelajahi rincian acara.`
                  : "Peserta dapat mendaftar dan menjelajahi rincian acara sebelum kegiatan dimulai."}
              </p>
            </div>
          </div>
          {surveys > 0 ? (
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
              <ClipboardCheckIcon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary-500"
              />
              <div className="flex flex-col gap-1">
                <h3 className="text-small-strong text-foreground">
                  Survei mengikuti pengumpulan tugas
                </h3>
                <p className="text-caption text-muted-foreground">
                  Survei tersedia setelah tugas milestone dikumpulkan. Milestone
                  berikutnya dibuka setelah survei selesai.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
