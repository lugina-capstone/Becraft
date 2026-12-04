import {
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  InfoIcon,
  LayersIcon,
  UsersIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { db } from "@/lib/db";
import { assessableEvents, loadEventResults } from "@/lib/event-results";
import { eventPhase, eventPhaseLabels } from "@/lib/event-rules";
import { formatDate, formatDateTime } from "@/lib/format";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Peserta acara" };

const PATH = "/ruang-kerja/peserta";

export default async function ParticipantsPage({
  searchParams,
}: PageProps<"/ruang-kerja/peserta">) {
  const user = await requirePermission("assessment:manage");
  const events = await assessableEvents(
    user.membership!.organization.id,
    user.id,
  );
  const sp = await searchParams;
  const selectedId = param(sp, "acara");

  if (events.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Peserta Acara / Pengelolaan data"
          title="Peserta acara"
          description="Kelola data peserta dan tinjau pengisian survei pada setiap milestone acara."
        />
        <EmptyState
          icon={UsersIcon}
          title="Belum ada acara terbit"
          description="Data peserta tersedia setelah acara diterbitkan."
        />
      </div>
    );
  }

  const event = events.find((e) => e.id === selectedId) ?? null;
  // ID yang diisi tetapi bukan acara milik pengajar ini tidak disamakan dengan "belum memilih".
  if (!event && selectedId && selectedId !== "semua") notFound();

  // #34 Empty state awal sebelum memilih acara.
  if (!event) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          eyebrow="Peserta Acara / Pengelolaan data"
          title="Peserta acara"
          description="Kelola data peserta dan tinjau pengisian survei pada setiap milestone acara."
        />
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="sm:w-96">
            <SearchParamSelect
              name="acara"
              label="Acara"
              options={[
                { value: "semua", label: "Pilih acara…" },
                ...events.map((e) => ({ value: e.id, label: e.title })),
              ]}
            />
          </div>
          <span className="text-small text-muted-foreground">
            Data peserta akan ditampilkan setelah acara dipilih.
          </span>
        </div>

        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-h2 text-foreground">
              Pilih acara untuk mulai meninjau peserta
            </h2>
            <p className="text-small text-muted-foreground">
              Gunakan pemilih acara di atas untuk melihat peserta terdaftar,
              data survei tiap milestone, dan catatan peninjauan guru.
            </p>
          </div>
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Pilih acara",
                body: "Tampilkan data peserta dan survei dari satu acara terpilih.",
              },
              {
                num: "02",
                title: "Filter milestone",
                body: "Fokus pada milestone atau status survei yang ingin ditinjau.",
              },
              {
                num: "03",
                title: "Buka detail peserta",
                body: "Tinjau ringkasan respons survei dan simpan catatan internal guru.",
              },
            ].map((step) => (
              <li
                key={step.num}
                className="flex flex-col gap-1.5 rounded-xl border border-border bg-muted/40 p-4"
              >
                <span className="text-overline text-primary-500">
                  {step.num}
                </span>
                <span className="text-small-strong text-foreground">
                  {step.title}
                </span>
                <p className="text-small text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="text-caption text-muted-foreground">
              Buka cepat:
            </span>
            {events.slice(0, 4).map((ev) => (
              <Link
                key={ev.id}
                href={`${PATH}?acara=${ev.id}`}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                {ev.title}
                <ArrowUpRightIcon aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const q = param(sp, "q").trim().toLowerCase();
  const order = param(sp, "milestone");
  const survey = param(sp, "survei");

  const [{ milestones, rows }, reviews] = await Promise.all([
    loadEventResults(event.id, event.kkm),
    db.participantMilestoneReview.findMany({
      where: { milestone: { eventId: event.id }, reviewedAt: { not: null } },
      select: { milestoneId: true, userId: true },
    }),
  ]);
  const reviewedSet = new Set(
    reviews.map((r) => `${r.milestoneId}:${r.userId}`),
  );

  const entries = rows.flatMap((r) =>
    r.cells.map((c) => ({ row: r, cell: c })),
  );
  const filtered = entries.filter(
    ({ row, cell }) =>
      (!q ||
        row.name.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q)) &&
      (!order || String(cell.milestone.order) === order) &&
      (!survey ||
        (survey === "terkirim"
          ? Boolean(cell.response)
          : cell.hasSurvey && !cell.response)),
  );
  const page = pageOf(sp);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const responses = entries.filter((e) => e.cell.response).length;
  const activeMilestone = order
    ? (milestones.find((m) => String(m.order) === order) ?? null)
    : null;
  const phaseLabel = eventPhaseLabels[eventPhase(event)];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Peserta Acara / Pengelolaan data"
        title="Peserta acara"
        description={
          activeMilestone
            ? `${event.title} | Data difokuskan pada Milestone ${activeMilestone.order} — ${activeMilestone.title}.`
            : `${event.title} | Kelola data peserta dan respons survei per milestone.`
        }
      />
      <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="sm:w-96">
          <SearchParamSelect
            name="acara"
            label="Pilih acara"
            defaultValue=""
            options={events.map((e) => ({ value: e.id, label: e.title }))}
          />
        </div>
        <span className="text-small text-muted-foreground">
          {event.startsAt ? `${formatDate(event.startsAt)} | ` : ""}
          Acara {phaseLabel.toLowerCase()}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={UsersIcon} label="Peserta acara" value={rows.length} />
        <StatCard
          icon={ClipboardCheckIcon}
          label="Respons survei terkirim"
          value={responses}
        />
        <StatCard
          icon={LayersIcon}
          label="Milestone acara"
          value={milestones.length}
        />
      </div>
      <SectionCard
        title={
          activeMilestone
            ? `Data peserta | Milestone ${activeMilestone.order}`
            : "Data peserta per milestone"
        }
        description={
          activeMilestone
            ? `${filtered.length} data untuk ${activeMilestone.title}. Buka detail untuk meninjau data satu peserta.`
            : "Satu baris mewakili respons survei seorang peserta pada satu milestone."
        }
      >
        <div className="grid grid-cols-1 gap-3 px-4 pb-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_14rem_12rem]">
          <SearchParamInput
            label="Cari peserta"
            placeholder="Cari nama atau email peserta…"
          />
          <SearchParamSelect
            name="milestone"
            label="Filter milestone"
            options={[
              { value: "semua", label: "Semua milestone" },
              ...milestones.map((m) => ({
                value: String(m.order),
                label: `Milestone ${m.order} | ${m.title}`,
              })),
            ]}
          />
          <SearchParamSelect
            name="survei"
            label="Filter status survei"
            options={[
              { value: "semua", label: "Semua status survei" },
              { value: "terkirim", label: "Terkirim" },
              { value: "belum", label: "Belum diisi" },
            ]}
          />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama peserta</TableHead>
                <TableHead>Milestone</TableHead>
                <TableHead>Status survei</TableHead>
                <TableHead>Skor instrumen</TableHead>
                <TableHead>Dikirim</TableHead>
                <TableHead className="text-center">Tindakan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-small text-muted-foreground"
                  >
                    Tidak ada data yang cocok.
                  </TableCell>
                </TableRow>
              )}
              {visible.map(({ row, cell }) => {
                const isReviewed = reviewedSet.has(
                  `${cell.milestone.id}:${row.userId}`,
                );
                return (
                  <TableRow key={`${row.userId}-${cell.milestone.id}`}>
                    <TableCell>
                      <span className="block text-small-strong text-foreground">
                        {row.name}
                      </span>
                      <span className="block text-caption text-muted-foreground">
                        {row.email}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block text-small-strong text-foreground">
                        Milestone {cell.milestone.order}
                      </span>
                      <span className="block text-caption text-muted-foreground">
                        {cell.milestone.title}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          size="sm"
                          tone={
                            !cell.hasSurvey
                              ? "neutral"
                              : cell.response
                                ? "success"
                                : "warning"
                          }
                        >
                          {!cell.hasSurvey
                            ? "Tanpa survei"
                            : cell.response
                              ? "Terkirim"
                              : "Belum diisi"}
                        </Badge>
                        {isReviewed && (
                          <Badge size="sm" tone="primary">
                            <CheckCircle2Icon aria-hidden="true" />
                            Ditinjau
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-body-strong">
                      {cell.instrument === null
                        ? "—"
                        : `${cell.instrument.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 5`}
                    </TableCell>
                    <TableCell className="text-small">
                      {cell.response
                        ? formatDateTime(cell.response.submittedAt)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <Link
                        href={`/ruang-kerja/peserta/${event.id}/${row.userId}?m=${cell.milestone.order}${order ? `&fromM=${order}` : ""}`}
                        className={buttonVariants({
                          size: "sm",
                          variant: "secondary",
                        })}
                      >
                        Lihat detail
                        <ArrowUpRightIcon aria-hidden="true" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <ListFooter
          page={page}
          pageSize={PAGE_SIZE}
          total={filtered.length}
          noun="respons"
          labeledButtons
          hrefFor={(p) => hrefWith(PATH, sp, { page: p })}
          alwaysShowPagination
        />
      </SectionCard>
      <p className="flex items-start gap-2 text-caption text-muted-foreground">
        <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Skor instrumen 1–5 adalah rata-rata jawaban skala survei, bukan nilai
        tugas.
      </p>
    </div>
  );
}
