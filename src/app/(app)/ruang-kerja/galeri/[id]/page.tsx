import { ArrowRightIcon, ImagesIcon, LockIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  hrefWith,
  PAGE_SIZE,
  pageOf,
  param,
} from "@/app/(app)/_components/href";
import {
  SearchParamInput,
  SearchParamSelect,
} from "@/app/(app)/_components/list-controls";
import { ListFooter } from "@/app/(app)/_components/list-footer";
import { SectionCard } from "@/app/(app)/_components/section-card";
import { PhaseBadge } from "@/app/(app)/jelajah/_components/phase-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireOwnAssessableEvent } from "@/lib/assessment";
import { eventPhase } from "@/lib/event-rules";
import { kkmStatusLabel, loadEventResults } from "@/lib/event-results";
import { formatDate, formatScore } from "@/lib/format";

export const metadata: Metadata = { title: "Galeri karya acara" };

const RESULT_OPTIONS = [
  { value: "semua", label: "Semua hasil" },
  { value: "lulus", label: "Mencapai KKM" },
  { value: "bawah", label: "Di bawah KKM" },
  { value: "belum", label: "Belum lengkap" },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function EventGalleryPage({
  params,
  searchParams,
}: PageProps<"/ruang-kerja/galeri/[id]">) {
  const { id } = await params;
  const { event } = await requireOwnAssessableEvent(id);
  const sp = await searchParams;
  const PATH = `/ruang-kerja/galeri/${id}`;
  const q = param(sp, "q").trim().toLowerCase();
  const resultFilter = param(sp, "hasil");
  const { milestones, rows } = await loadEventResults(id, event.kkm);

  const completedCount = rows.filter(
    (r) => milestones.length > 0 && r.submitted >= milestones.length,
  ).length;
  const gradedCount = rows.filter(
    (r) => milestones.length > 0 && r.graded >= milestones.length,
  ).length;

  const filtered = rows.filter((r) => {
    if (
      q &&
      !r.name.toLowerCase().includes(q) &&
      !r.email.toLowerCase().includes(q)
    )
      return false;
    if (
      resultFilter &&
      resultFilter !== "semua" &&
      r.kkmStatus !== resultFilter
    )
      return false;
    return true;
  });

  const page = pageOf(sp);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const milestoneFlow = milestones.map((m) => m.title).join(" → ");

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/ruang-kerja/galeri" className="hover:text-foreground">
          Galeri Karya
        </Link>{" "}
        / {event.title}
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-display text-foreground">{event.title}</h1>
          <p className="text-small text-muted-foreground">
            Arsip hasil pekerjaan peserta
            {event.startsAt && event.endsAt
              ? ` | ${formatDate(event.startsAt)} – ${formatDate(event.endsAt)}`
              : ""}
          </p>
        </div>
        <Badge tone="neutral" className="w-fit shrink-0">
          <LockIcon aria-hidden="true" />
          Hanya baca
        </Badge>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl bg-primary-50 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-caption text-label">
          <PhaseBadge phase={eventPhase(event)} />
          <span>
            {rows.length} peserta | {milestones.length} milestone
          </span>
        </div>
        {milestoneFlow && (
          <p className="text-body-strong text-foreground">{milestoneFlow}</p>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-small text-label">
          <span>
            {completedCount} dari {rows.length} peserta menyelesaikan milestone
          </span>
          <span>
            Penilaian lengkap: {gradedCount} dari {rows.length} peserta
          </span>
        </div>
      </section>

      <SectionCard
        title="Karya berdasarkan peserta"
        description="Buka detail untuk melihat bukti karya, umpan balik, dan riwayat versi."
      >
        <div className="grid grid-cols-1 gap-3 px-4 pb-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_13rem]">
          <SearchParamInput
            label="Cari peserta"
            placeholder="Cari nama atau email peserta…"
          />
          <SearchParamSelect
            name="hasil"
            label="Filter hasil"
            options={RESULT_OPTIONS}
          />
        </div>
        {visible.length === 0 ? (
          <EmptyState
            icon={ImagesIcon}
            title={
              q || resultFilter
                ? "Tidak ada peserta yang cocok"
                : "Belum ada karya"
            }
            description={
              q || resultFilter
                ? "Coba ubah kata kunci pencarian atau filter hasil."
                : "Karya tampil setelah peserta mengumpulkan tugas milestone."
            }
            className="border-0 py-10"
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama peserta</TableHead>
                  <TableHead>Progres milestone</TableHead>
                  <TableHead>Status penilaian</TableHead>
                  <TableHead>Nilai akhir</TableHead>
                  <TableHead className="text-center">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((r) => (
                  <TableRow key={r.userId}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption-strong text-primary-600">
                          {initials(r.name)}
                        </span>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-small-strong text-foreground">
                            {r.name}
                          </span>
                          <span className="truncate text-caption text-muted-foreground">
                            {r.team ? `${r.team} | ${r.email}` : r.email}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex w-28 flex-col gap-1">
                        <span className="text-small text-label">
                          {r.submitted} dari {milestones.length}
                        </span>
                        <Progress
                          value={
                            milestones.length === 0
                              ? 0
                              : (r.submitted / milestones.length) * 100
                          }
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          size="sm"
                          tone={
                            r.graded === milestones.length &&
                            milestones.length > 0
                              ? "primary"
                              : "neutral"
                          }
                        >
                          {r.graded === milestones.length &&
                          milestones.length > 0
                            ? "Sudah dinilai"
                            : `${r.graded}/${milestones.length} dinilai`}
                        </Badge>
                        {r.kkmStatus !== "belum" && (
                          <Badge
                            size="sm"
                            tone={
                              r.kkmStatus === "lulus" ? "success" : "danger"
                            }
                          >
                            {kkmStatusLabel[r.kkmStatus]}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-body-strong">
                      {r.final === null ? "—" : formatScore(r.final)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Link
                        href={`${PATH}/${r.userId}`}
                        className={buttonVariants({
                          variant: "secondary",
                          size: "sm",
                        })}
                      >
                        Lihat detail
                        <ArrowRightIcon aria-hidden="true" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <ListFooter
          page={page}
          pageSize={PAGE_SIZE}
          total={filtered.length}
          noun="peserta"
          labeledButtons
          hrefFor={(p) => hrefWith(PATH, sp, { page: p })}
          alwaysShowPagination
        />
      </SectionCard>
    </div>
  );
}
