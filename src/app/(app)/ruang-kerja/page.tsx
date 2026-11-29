import { ArrowUpRightIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireHomeRole } from "@/app/(app)/home-guard";
import { TrainerHome } from "@/app/(app)/ruang-kerja/_components/trainer-home";
import { PhaseBadge } from "@/app/(app)/jelajah/_components/phase-badge";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { db } from "@/lib/db";
import { COVER_CLASS, coverToneFor } from "@/lib/event-cover";
import { eventPhase } from "@/lib/event-rules";
import { formatDate, formatLongDate, greeting } from "@/lib/format";
import { countPendingReview } from "@/lib/review-queue";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ruang Kerja" };

export default async function RuangKerjaPage() {
  const user = await requireHomeRole(["GURU", "ASESOR", "TRAINER"]);
  const organizationId = user.membership!.organization.id;
  if (user.role === "TRAINER") {
    return (
      <TrainerHome
        userId={user.id}
        firstName={user.name.split(" ")[0]!}
        organizationId={organizationId}
        organizationName={user.membership!.organization.name}
      />
    );
  }
  const events = await db.event.findMany({
    where: { organizationId, creatorId: user.id, status: { not: "DRAFT" } },
    orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
    take: 6,
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      startsAt: true,
      endsAt: true,
      field: { select: { name: true } },
      _count: { select: { enrollments: true, milestones: true } },
      milestones: {
        select: {
          submissions: {
            distinct: ["userId"],
            select: { userId: true },
          },
        },
      },
    },
  });
  const [published, pendingReview, rubrics] = await Promise.all([
    db.event.count({
      where: { organizationId, creatorId: user.id, status: "PUBLISHED" },
    }),
    countPendingReview({ organizationId, creatorId: user.id }),
    db.rubric.findMany({
      where: { organizationId, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 3,
      select: { id: true, title: true, _count: { select: { criteria: true } } },
    }),
  ]);
  const cards = events.map((e) => {
    const phase = eventPhase(e);
    const done = e.milestones.reduce((s, m) => s + m.submissions.length, 0);
    const tasks = e._count.enrollments * e._count.milestones;
    return { e, phase, done, tasks };
  });
  const ongoingEvents = cards.filter((c) => c.phase === "ongoing");
  const activeParticipants = ongoingEvents.reduce(
    (s, c) => s + c.e._count.enrollments,
    0,
  );
  const isEmpty = cards.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow={formatLongDate(new Date())}
          title={`${greeting()}, ${user.name.split(" ")[0]}.`}
          description={
            isEmpty
              ? "Mulai ruang belajar pertama Anda untuk membimbing peserta berkarya."
              : "Bantu ide peserta berkembang menjadi karya nyata."
          }
        />
        <Link
          href="/ruang-kerja/acara/baru"
          className={buttonVariants({ className: "w-fit" })}
        >
          <PlusIcon aria-hidden="true" />
          Buat acara
        </Link>
      </div>
      <section className="grid grid-cols-1 gap-5 rounded-2xl bg-foreground p-6 text-inverse sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div className="flex flex-col gap-2">
          <span className="text-overline text-primary-200 uppercase">
            Belajar, Berkarya, Bertumbuh
          </span>
          <h2 className="text-display">
            {isEmpty ? "Ruang siap dibangun." : "Ruang untuk ide besar."}
          </h2>
          <p className="text-small text-inverse/75">
            {isEmpty
              ? "Rancang acara pertama dengan milestone belajar, rubrik 1–5, dan sertifikat otomatis."
              : "Kelola perjalanan belajar dengan lebih terarah, satu milestone dan satu karya pada satu waktu."}
          </p>
        </div>
        {[
          {
            value:
              published > 0 && published < 10
                ? String(published).padStart(2, "0")
                : String(published),
            label: "Acara terbit",
            sub:
              ongoingEvents.length > 0
                ? `${ongoingEvents.length} sedang berlangsung`
                : "Belum ada acara aktif",
          },
          {
            value: String(activeParticipants),
            label: "Peserta aktif",
            sub:
              activeParticipants > 0
                ? "Dalam acara berjalan"
                : "Menunggu pendaftaran",
          },
          {
            value: String(pendingReview),
            label: "Tugas perlu diperiksa",
            sub:
              pendingReview > 0
                ? "Rincian di Tugas & Penilaian"
                : "Belum ada kiriman",
            href: "/ruang-kerja/tugas",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="flex flex-col justify-center gap-1 border-t border-inverse/20 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5"
          >
            <span className="text-display">{s.value}</span>
            <span className="text-small-strong">{s.label}</span>
            {s.href && pendingReview > 0 ? (
              <Link
                href={s.href}
                className="text-caption text-primary-200 hover:underline"
              >
                {s.sub}
              </Link>
            ) : (
              <span className="text-caption text-inverse/65">{s.sub}</span>
            )}
          </div>
        ))}
      </section>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-h2 text-foreground">
          {isEmpty ? "Belum ada acara" : "Acara Anda"}
        </h2>
        {!isEmpty && (
          <Link
            href="/ruang-kerja/acara"
            className="text-small text-primary-600 hover:underline"
          >
            Semua acara
          </Link>
        )}
      </div>
      {isEmpty ? (
        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-col gap-1">
            <h3 className="text-h3 text-foreground">
              Langkah memulai acara pertama
            </h3>
            <p className="text-small text-muted-foreground">
              Ikuti tiga tahap singkat untuk membuka ruang belajar bagi peserta
              Anda.
            </p>
          </div>
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                title: "1. Isi informasi & milestone",
                body: "Tentukan judul, bidang, periode, dan susun tahapan pengerjaan berurutan.",
              },
              {
                title: "2. Pilih rubrik 1–5 & sertifikat",
                body: "Tetapkan kriteria penilaian tanpa bobot serta syarat kelulusan KKM.",
              },
              {
                title: "3. Terbitkan & pantau progres",
                body: "Buka acara di Jelajah, nilai karya peserta, dan kirim umpan balik.",
              },
            ].map((step) => (
              <li
                key={step.title}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-4"
              >
                <span className="text-small-strong text-foreground">
                  {step.title}
                </span>
                <p className="text-small text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/ruang-kerja/acara/baru"
            className={buttonVariants({ className: "w-fit" })}
          >
            <PlusIcon aria-hidden="true" />
            Buat acara pertama
          </Link>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ e, phase, done, tasks }) => (
            <article
              key={e.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div
                className={cn(
                  "flex flex-col gap-2 p-5",
                  COVER_CLASS[coverToneFor(e.id)],
                )}
              >
                <span className="text-overline uppercase opacity-80">
                  {e.field?.name ?? "Umum"}
                </span>
                <h3 className="line-clamp-2 text-h2 break-words">{e.title}</h3>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-center justify-between">
                  <PhaseBadge phase={phase} />
                  <span className="text-caption text-muted-foreground">
                    {e._count.enrollments} peserta
                  </span>
                </div>
                {e.startsAt && e.endsAt && (
                  <span className="text-small text-label">
                    {formatDate(e.startsAt)} – {formatDate(e.endsAt)}
                  </span>
                )}
                <div className="flex items-center justify-between text-small">
                  <span className="text-label">Pengumpulan milestone</span>
                  <span className="text-small-strong text-foreground">
                    {tasks === 0 ? 0 : Math.round((done / tasks) * 100)}%
                  </span>
                </div>
                <Progress value={tasks === 0 ? 0 : (done / tasks) * 100} />
                <span className="text-caption text-muted-foreground">
                  {done} dari {tasks} tugas dikumpulkan
                </span>
                <Link
                  href={`/ruang-kerja/tugas/${e.id}`}
                  className={buttonVariants({
                    variant: "link",
                    size: "sm",
                    className: "mt-auto w-fit px-0",
                  })}
                >
                  {phase === "finished" ? "Lihat hasil" : "Lihat progres"}
                  <ArrowUpRightIcon aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
      {rubrics.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-h3 text-foreground">Rubrik siap pakai</h2>
            <Link
              href="/ruang-kerja/rubrik"
              className="text-small text-primary-600 hover:underline"
            >
              Semua rubrik
            </Link>
          </div>
          <ul className="flex flex-col divide-y divide-border">
            {rubrics.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/ruang-kerja/rubrik/${r.id}`}
                  className="flex justify-between gap-2 py-2 text-small hover:text-primary-600"
                >
                  <span className="text-small-strong">{r.title}</span>
                  <span className="text-muted-foreground">
                    {r._count.criteria} kriteria · Skala 1–5
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
