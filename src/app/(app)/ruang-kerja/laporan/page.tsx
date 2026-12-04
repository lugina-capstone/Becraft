import {
  ArrowRightIcon,
  ChartColumnIcon,
  FileSignatureIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  InfoIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";

import { PAGE_SIZE, pageOf, param } from "@/app/(app)/_components/href";
import { ListFooter } from "@/app/(app)/_components/list-footer";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { assessableEvents, loadEventResults } from "@/lib/event-results";
import {
  BERITA_ACARA_UNAVAILABLE,
  beritaAcaraAvailability,
} from "@/lib/event-rules";
import { formatDate, formatDateTime, formatScore } from "@/lib/format";
import {
  applyReportFilters,
  parseReportFilters,
  reportFilterQuery,
  summarizeReportFilters,
} from "@/lib/report-filter";
import { requirePermission } from "@/lib/session";
import { cn } from "@/lib/utils";

import { ReportFilterBar } from "./_components/report-filter-bar";

export const metadata: Metadata = { title: "Laporan acara" };

export default async function ReportPage({
  searchParams,
}: PageProps<"/ruang-kerja/laporan">) {
  const user = await requirePermission("assessment:manage");
  const events = await assessableEvents(
    user.membership!.organization.id,
    user.id,
  );
  const sp = await searchParams;
  const requestedId = param(sp, "acara");
  const event = requestedId
    ? events.find((e) => e.id === requestedId)
    : (events[0] ?? null);
  // ID yang tidak dikenal tidak diganti diam-diam dengan acara lain.
  if (event === undefined) notFound();

  if (!event) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Laporan acara"
          description="Ringkasan progres, hasil penilaian, dan sertifikat dari acara terpilih."
        />
        <EmptyState
          icon={ChartColumnIcon}
          title="Belum ada acara terbit"
          description="Laporan tersedia setelah acara diterbitkan."
        />
      </div>
    );
  }

  const { milestones, rows } = await loadEventResults(event.id, event.kkm);
  const filters = parseReportFilters(sp);
  const { visibleMilestones, filteredRows, summary } = applyReportFilters(
    milestones,
    rows,
    filters,
  );
  const { summaryText, hasActiveFilters, activeCount } = summarizeReportFilters(
    filters,
    rows,
    milestones,
  );

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const page = Math.min(pageOf(sp), pageCount);
  const visibleRows = filteredRows.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const filterQuery = reportFilterQuery(event.id, filters);
  const exportQuery = new URLSearchParams(filterQuery);
  exportQuery.delete("acara");
  const exportSuffix = exportQuery.toString()
    ? `?${exportQuery.toString()}`
    : "";

  const generatedAt = new Date();
  const beritaAcara = beritaAcaraAvailability(event, generatedAt);
  const pct = (n: number) =>
    summary.participantCount === 0 ? 0 : (n / summary.participantCount) * 100;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <span>Laporan</span>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Laporan acara</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <PageHeader
          title="Laporan acara"
          description="Ringkasan progres, hasil penilaian, dan sertifikat dari acara terpilih."
        />
      </div>

      <ReportFilterBar
        key={`${event.id}:${filterQuery}`}
        basePath="/ruang-kerja/laporan"
        eventId={event.id}
        events={events.map((e) => ({ id: e.id, title: e.title }))}
        participants={rows.map((r) => ({ userId: r.userId, name: r.name }))}
        milestones={milestones.map((m) => ({
          id: m.id,
          order: m.order,
          title: m.title,
        }))}
        initialFilters={filters}
        summaryText={summaryText}
        activeCount={activeCount}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-h2 text-foreground">{event.title}</h2>
          <p className="text-small text-muted-foreground">
            {event.startsAt && event.endsAt
              ? `${formatDate(event.startsAt)} – ${formatDate(event.endsAt)} | `
              : ""}
            Dibuat {formatDateTime(generatedAt)} WIB
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/acara/${event.id}/laporan/pdf${exportSuffix}`}
            className={buttonVariants({
              variant: "secondary",
              className: "w-fit",
            })}
          >
            <FileTextIcon aria-hidden="true" />
            Unduh PDF
          </a>
          <a
            href={`/api/acara/${event.id}/laporan/excel${exportSuffix}`}
            className={buttonVariants({
              variant: "secondary",
              className: "w-fit",
            })}
          >
            <FileSpreadsheetIcon aria-hidden="true" />
            Unduh Excel
          </a>
          {beritaAcara === "ready" ? (
            <a
              href={`/api/acara/${event.id}/laporan/berita-acara`}
              className={buttonVariants({
                variant: "secondary",
                className: "w-fit",
              })}
            >
              <FileSignatureIcon aria-hidden="true" />
              Generate berita acara
            </a>
          ) : (
            <Button
              variant="secondary"
              className="w-fit"
              disabled
              title={BERITA_ACARA_UNAVAILABLE[beritaAcara]}
            >
              <FileSignatureIcon aria-hidden="true" />
              Generate berita acara
            </Button>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Peserta",
            value: summary.participantCount,
            note: hasActiveFilters
              ? `Dari ${rows.length} peserta acara`
              : "Seluruh peserta acara",
          },
          {
            label: "Pekerjaan selesai",
            value: `${summary.completedTasks} / ${summary.totalTasks}`,
            note: "Milestone dan survei selesai",
          },
          {
            label: "Rata-rata progres",
            value: `${summary.avgProgressPct}%`,
            note: `Berdasarkan ${visibleMilestones.length} milestone terpilih`,
          },
          {
            label: "Rata-rata nilai akhir",
            value:
              summary.avgFinalScore === null
                ? "—"
                : formatScore(summary.avgFinalScore),
            note: `Dari ${summary.completeFinalCount} peserta dengan nilai lengkap`,
            highlight: true,
          },
        ].map((s) => (
          <div
            key={s.label}
            className={cn(
              "flex flex-col gap-1 rounded-2xl border p-5",
              s.highlight
                ? "border-primary-200 bg-primary-50"
                : "border-border bg-card",
            )}
          >
            <dt className="text-small text-label">{s.label}</dt>
            <dd className="text-stat text-foreground">{s.value}</dd>
            <dd className="text-caption text-muted-foreground">{s.note}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 lg:flex-row lg:items-center">
        <div className="flex flex-col gap-1 lg:w-72">
          <h2 className="text-h3 text-foreground">Status KKM peserta</h2>
          <p className="text-caption text-muted-foreground">
            KKM nilai akhir: {event.kkm} | dihitung setelah semua milestone
            dinilai
          </p>
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div
            className="flex h-3 overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label={`${summary.passedCount} lulus, ${summary.belowCount} di bawah KKM, ${summary.pendingCount} belum lengkap`}
          >
            <span
              className="bg-primary-500"
              style={{ width: `${pct(summary.passedCount)}%` }}
            />
            <span
              className="bg-warning-500"
              style={{ width: `${pct(summary.belowCount)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption">
            <span className="text-primary-600">
              {summary.passedCount} peserta lulus KKM
            </span>
            <span className="text-warning-700">
              {summary.belowCount} peserta di bawah KKM
            </span>
            <span className="text-muted-foreground">
              {summary.pendingCount} belum lengkap
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-h2 text-foreground">Ringkasan peserta</h2>
            <p className="text-small text-muted-foreground">
              Nilai akhir dan kondisi sertifikat setiap peserta sesuai cakupan
              filter.
            </p>
          </div>
          <Link
            href={`/ruang-kerja/laporan/detail?${filterQuery}`}
            className={buttonVariants({ className: "w-fit" })}
          >
            Lihat detail lengkap
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama peserta</TableHead>
                <TableHead>Progres</TableHead>
                <TableHead>Penilaian</TableHead>
                <TableHead>Nilai akhir</TableHead>
                <TableHead>Status KKM &amp; sertifikat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleRows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-10 text-center text-small text-muted-foreground"
                  >
                    {hasActiveFilters
                      ? "Tidak ada peserta yang sesuai dengan filter saat ini."
                      : "Belum ada peserta."}
                  </TableCell>
                </TableRow>
              )}
              {visibleRows.map((entry) => {
                const { row } = entry;
                const totalCols = visibleMilestones.length;
                return (
                  <TableRow key={row.userId}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-small-strong text-foreground">
                          {row.name}
                        </span>
                        {row.team && (
                          <span className="text-caption text-muted-foreground">
                            {row.team}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-small">
                      <div className="flex flex-col">
                        <span>
                          {entry.scopedDone} dari {totalCols} selesai
                        </span>
                        <span className="text-caption text-muted-foreground">
                          {entry.scopedProgressPct}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        size="sm"
                        tone={
                          totalCols > 0 && entry.scopedGraded === totalCols
                            ? "primary"
                            : "neutral"
                        }
                      >
                        {totalCols > 0 && entry.scopedGraded === totalCols
                          ? "Sudah dinilai"
                          : `${entry.scopedGraded}/${totalCols} dinilai`}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-body-strong">
                      {row.final === null ? "—" : formatScore(row.final)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <Badge
                          size="sm"
                          className="w-fit"
                          tone={
                            row.kkmStatus === "lulus"
                              ? "success"
                              : row.kkmStatus === "bawah"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {row.kkmStatus === "lulus"
                            ? "KKM lulus"
                            : row.kkmStatus === "bawah"
                              ? "Di bawah KKM"
                              : "Belum lengkap"}
                        </Badge>
                        <span className="text-caption text-muted-foreground">
                          {row.certificate ? "Terbit otomatis" : "Belum terbit"}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <ListFooter
            page={page}
            pageSize={PAGE_SIZE}
            total={filteredRows.length}
            noun="peserta"
            labeledButtons
            showPageSummary
            hrefFor={(p) =>
              `/ruang-kerja/laporan?${reportFilterQuery(event.id, filters, {
                page: p > 1 ? p : null,
              })}`
            }
            alwaysShowPagination
          />
        </div>
      </section>

      <p className="flex items-start gap-2 text-caption text-muted-foreground">
        <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Rata-rata nilai akhir dihitung dari peserta dengan seluruh nilai
        milestone tersedia. Sertifikat terbit otomatis setelah seluruh syarat
        acara terpenuhi.
      </p>
    </div>
  );
}
