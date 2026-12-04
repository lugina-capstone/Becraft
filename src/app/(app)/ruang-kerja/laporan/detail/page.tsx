import {
  ArrowLeftIcon,
  ChartColumnIcon,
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
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { assessableEvents, loadEventResults } from "@/lib/event-results";
import { formatDate, formatDateTime, formatScore } from "@/lib/format";
import {
  applyReportFilters,
  parseReportFilters,
  reportFilterQuery,
  summarizeReportFilters,
} from "@/lib/report-filter";
import { requirePermission } from "@/lib/session";

import { ReportFilterBar } from "../_components/report-filter-bar";

export const metadata: Metadata = { title: "Detail lengkap laporan" };

export default async function ReportDetailPage({
  searchParams,
}: PageProps<"/ruang-kerja/laporan/detail">) {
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
          title="Detail lengkap laporan"
          description="Matriks progres, skor rubrik, nilai konversi, dan survei per milestone."
        />
        <EmptyState
          icon={ChartColumnIcon}
          title="Belum ada acara terbit"
          description="Detail laporan tersedia setelah acara diterbitkan."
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
  const totalColumnCount = 5 + visibleMilestones.length;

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
              <BreadcrumbLink
                render={<Link href={`/ruang-kerja/laporan?${filterQuery}`} />}
              >
                Laporan acara
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Detail lengkap laporan</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <PageHeader
          title="Detail lengkap laporan"
          description="Rincian nilai konversi, skor rubrik mentah, status survei, dan pencapaian KKM untuk setiap milestone."
          actions={
            <Link
              href={`/ruang-kerja/laporan?${filterQuery}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              <ArrowLeftIcon aria-hidden="true" />
              Kembali ke ringkasan
            </Link>
          }
        />
      </div>

      <ReportFilterBar
        key={`${event.id}:${filterQuery}`}
        basePath="/ruang-kerja/laporan/detail"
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
            KKM {event.kkm} | Dibuat {formatDateTime(generatedAt)} WIB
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
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-small text-muted-foreground">
          <span className="text-small-strong text-foreground">
            {summary.participantCount} peserta
          </span>{" "}
          | {visibleMilestones.length} milestone | {summary.completedTasks} /{" "}
          {summary.totalTasks} pekerjaan selesai ({summary.avgProgressPct}%)
        </p>
        <div className="flex flex-wrap items-center gap-4 text-caption text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-success-500"
              aria-hidden="true"
            />
            ≥ 50% selesai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-warning-500"
              aria-hidden="true"
            />
            &lt; 50% selesai
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-44">Nama peserta</TableHead>
              <TableHead className="min-w-28">Progres</TableHead>
              {visibleMilestones.map((m) => (
                <TableHead key={m.id} className="min-w-40">
                  <div className="flex flex-col">
                    <span>Milestone {m.order}</span>
                    <span className="max-w-40 truncate text-caption font-normal text-muted-foreground">
                      {m.title}
                    </span>
                  </div>
                </TableHead>
              ))}
              <TableHead>Nilai akhir</TableHead>
              <TableHead>Penilaian</TableHead>
              <TableHead className="min-w-36">
                Status KKM &amp; sertifikat
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {visibleRows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={totalColumnCount}
                  className="py-10 text-center text-small text-muted-foreground"
                >
                  {hasActiveFilters
                    ? "Tidak ada data peserta yang sesuai dengan filter saat ini."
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
                      <span className="text-caption text-muted-foreground">
                        {row.team ?? row.email}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="text-small-strong text-foreground">
                        {entry.scopedDone} / {totalCols}
                      </span>
                      <Badge
                        size="sm"
                        className="w-fit"
                        tone={
                          entry.scopedProgressPct >= 50 ? "success" : "warning"
                        }
                      >
                        {entry.scopedProgressPct}% selesai
                      </Badge>
                    </div>
                  </TableCell>

                  {entry.scopedCells.map((cell) => {
                    const grade = cell.latest?.grade;
                    return (
                      <TableCell key={cell.milestone.id} className="align-top">
                        <div className="flex flex-col gap-1">
                          {grade ? (
                            <>
                              <span className="text-body-strong text-foreground">
                                {formatScore(grade.score)}
                              </span>
                              {typeof grade.totalScore === "number" &&
                                typeof grade.maxScore === "number" && (
                                  <span className="text-caption text-muted-foreground">
                                    Rubrik {grade.totalScore} / {grade.maxScore}
                                  </span>
                                )}
                            </>
                          ) : cell.latest ? (
                            <Badge size="sm" tone="warning" className="w-fit">
                              Belum dinilai
                            </Badge>
                          ) : (
                            <span className="text-caption text-muted-foreground">
                              Belum mengumpulkan
                            </span>
                          )}

                          {cell.hasSurvey && (
                            <span
                              className={
                                cell.response
                                  ? "text-caption text-success-700"
                                  : "text-caption text-muted-foreground"
                              }
                            >
                              {cell.response
                                ? cell.instrument !== null
                                  ? `Survei terkirim (${cell.instrument}/5)`
                                  : "Survei terkirim"
                                : "Survei belum diisi"}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    );
                  })}

                  <TableCell className="text-body-strong">
                    {row.final === null ? "—" : formatScore(row.final)}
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

          {filteredRows.length > 0 && (
            <TableFooter>
              <TableRow className="bg-primary-50/70 hover:bg-primary-50/70">
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-small-strong text-primary-700">
                      Rata-rata
                    </span>
                    <span className="text-caption font-normal text-muted-foreground">
                      Seluruh cakupan ({summary.participantCount} peserta)
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-small-strong text-foreground">
                  {summary.avgProgressPct}%
                </TableCell>
                {summary.milestoneAverages.map((mAvg) => (
                  <TableCell key={mAvg.milestoneId}>
                    <div className="flex flex-col">
                      <span className="text-small-strong text-foreground">
                        {mAvg.avgScore === null
                          ? "—"
                          : formatScore(mAvg.avgScore)}
                      </span>
                      <span className="text-caption font-normal text-muted-foreground">
                        {mAvg.gradedCount}/{summary.participantCount} dinilai
                      </span>
                    </div>
                  </TableCell>
                ))}
                <TableCell className="text-body-strong text-primary-700">
                  {summary.avgFinalScore === null
                    ? "—"
                    : formatScore(summary.avgFinalScore)}
                </TableCell>
                <TableCell className="text-caption font-normal text-muted-foreground">
                  {summary.completedTasks}/{summary.totalTasks} selesai
                </TableCell>
                <TableCell className="text-small-strong text-foreground">
                  {summary.passedCount}/{summary.participantCount} lulus KKM
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>

        <ListFooter
          page={page}
          pageSize={PAGE_SIZE}
          total={filteredRows.length}
          noun="peserta"
          labeledButtons
          showPageSummary
          hrefFor={(p) =>
            `/ruang-kerja/laporan/detail?${reportFilterQuery(
              event.id,
              filters,
              {
                page: p > 1 ? p : null,
              },
            )}`
          }
          alwaysShowPagination
        />
      </div>

      <p className="flex items-start gap-2 text-caption text-muted-foreground">
        <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Baris rata-rata dihitung dari seluruh peserta yang sesuai filter aktif.
        Ekspor PDF dan Excel mengikuti cakupan filter yang sama.
      </p>
    </div>
  );
}
