import { ArrowRightIcon, ImagesIcon, LockIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { hrefWith, pageOf, param } from "@/app/(app)/_components/href";
import {
  SearchParamInput,
  SearchParamSelect,
} from "@/app/(app)/_components/list-controls";
import { ListFooter } from "@/app/(app)/_components/list-footer";
import { PhaseBadge } from "@/app/(app)/jelajah/_components/phase-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { db } from "@/lib/db";
import { COVER_CLASS, coverToneFor } from "@/lib/event-cover";
import { phaseWhere } from "@/lib/event-query";
import { eventPhase } from "@/lib/event-rules";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Galeri karya" };

const PATH = "/ruang-kerja/galeri";
const PAGE_SIZE = 9;

const STATUS_OPTIONS = [
  { value: "semua", label: "Semua acara" },
  { value: "berlangsung", label: "Berlangsung" },
  { value: "belum", label: "Belum dimulai" },
  { value: "berakhir", label: "Berakhir" },
];

const SORT_OPTIONS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "terlama", label: "Terlama" },
  { value: "judul", label: "Judul A–Z" },
];

export default async function GalleryPage({
  searchParams,
}: PageProps<"/ruang-kerja/galeri">) {
  const user = await requirePermission("assessment:manage");
  const organizationId = user.membership!.organization.id;
  const sp = await searchParams;
  const q = param(sp, "q").trim();
  const status = param(sp, "status");
  const sort = param(sp, "urut") || "terbaru";
  const now = new Date();

  const orderBy =
    sort === "terlama"
      ? [{ startsAt: "asc" as const }, { createdAt: "asc" as const }]
      : sort === "judul"
        ? [{ title: "asc" as const }]
        : [{ startsAt: "desc" as const }, { createdAt: "desc" as const }];

  const events = await db.event.findMany({
    where: {
      AND: [
        {
          organizationId,
          creatorId: user.id,
          status: { not: "DRAFT" },
          ...(q
            ? { title: { contains: q, mode: "insensitive" as const } }
            : {}),
        },
        phaseWhere(status, now),
      ],
    },
    orderBy,
    select: {
      id: true,
      title: true,
      status: true,
      startsAt: true,
      endsAt: true,
      field: { select: { name: true } },
      milestones: { select: { id: true } },
      enrollments: {
        select: {
          userId: true,
          user: {
            select: {
              submissions: {
                distinct: ["milestoneId"],
                select: { milestone: { select: { eventId: true } } },
              },
            },
          },
        },
      },
    },
  });
  const page = pageOf(sp);
  const visible = events.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          eyebrow="Galeri Karya"
          title="Karya peserta"
          description="Jelajahi arsip pekerjaan peserta berdasarkan acara yang diikuti."
        />
        <Badge tone="neutral" className="w-fit">
          <LockIcon aria-hidden="true" />
          Hanya baca
        </Badge>
      </div>
      <section className="flex flex-col gap-1 rounded-2xl bg-primary-50 p-5">
        <h2 className="text-h3 text-foreground">
          Satu acara, satu arsip karya
        </h2>
        <p className="text-small text-label">
          Lihat hasil, umpan balik, dan riwayat versi. Untuk memberi atau
          mengubah nilai, buka Pantau Progres.
        </p>
      </section>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_12rem_11rem]">
        <SearchParamInput label="Cari acara" placeholder="Cari nama acara…" />
        <SearchParamSelect
          name="status"
          label="Status acara"
          options={STATUS_OPTIONS}
        />
        <SearchParamSelect
          name="urut"
          label="Urutkan"
          options={SORT_OPTIONS}
          defaultValue="terbaru"
        />
      </div>
      <div className="flex items-center justify-between">
        <h2 className="text-h2 text-foreground">Arsip berdasarkan acara</h2>
        <span className="text-small text-muted-foreground">
          {events.length} acara
        </span>
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon={ImagesIcon}
          title={q || status ? "Tidak ada acara yang cocok" : "Belum ada karya"}
          description={
            q || status
              ? "Coba ubah kata kunci pencarian atau filter status acara."
              : "Karya peserta tampil setelah acara terbit dan peserta mengumpulkan tugas."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((e) => {
            const total = e.milestones.length;
            const done = e.enrollments.filter(
              (en) =>
                total > 0 &&
                en.user.submissions.filter((s) => s.milestone.eventId === e.id)
                  .length >= total,
            ).length;
            const people = e.enrollments.length;
            return (
              <article
                key={e.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div
                  className={cn(
                    "flex flex-col gap-1.5 px-5 py-6",
                    COVER_CLASS[coverToneFor(e.id)],
                  )}
                >
                  <span className="text-overline uppercase opacity-80">
                    {e.field?.name ?? "Umum"}
                  </span>
                  <h3 className="line-clamp-2 text-h3 break-words">
                    {e.title}
                  </h3>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <PhaseBadge phase={eventPhase(e)} />
                    <span className="text-caption text-muted-foreground">
                      {people} peserta
                    </span>
                  </div>
                  {e.startsAt && e.endsAt && (
                    <span className="text-small text-muted-foreground">
                      {formatDate(e.startsAt)} – {formatDate(e.endsAt)}
                    </span>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-caption">
                      <span className="text-muted-foreground">
                        Penyelesaian milestone
                      </span>
                      <span className="text-small-strong text-foreground">
                        {done} dari {people} peserta
                      </span>
                    </div>
                    <Progress
                      value={people === 0 ? 0 : (done / people) * 100}
                    />
                    <span className="text-caption text-muted-foreground">
                      {people - done} peserta belum selesai
                    </span>
                  </div>
                  <Link
                    href={`${PATH}/${e.id}`}
                    className={buttonVariants({ className: "mt-auto" })}
                  >
                    Lihat karya
                    <ArrowRightIcon aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <ListFooter
        page={page}
        pageSize={PAGE_SIZE}
        total={events.length}
        noun="acara"
        labeledButtons
        hrefFor={(p) => hrefWith(PATH, sp, { page: p })}
        alwaysShowPagination
      />
    </div>
  );
}
