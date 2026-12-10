import {
  ArrowUpRightIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  HourglassIcon,
  InfoIcon,
  RotateCcwIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { hrefWith, pageOf, param } from "@/app/(app)/_components/href";
import { LinkTabs } from "@/app/(app)/_components/link-tabs";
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
import { formatDate, formatDateTime, formatScore } from "@/lib/format";
import { requirePermission } from "@/lib/session";
import { awaitsReview } from "@/lib/submission-helpers";

export const metadata: Metadata = { title: "Tugas & penilaian" };

const PATH = "/ruang-kerja/tugas";
const PAGE_SIZE = 6;
const TABS = [
  { value: "perlu", label: "Perlu dinilai" },
  { value: "menunggu", label: "Menunggu revisi" },
  { value: "sudah", label: "Sudah dinilai" },
  { value: "belum", label: "Belum mengumpulkan" },
] as const;
type Tab = (typeof TABS)[number]["value"];

type Row = {
  key: string;
  tab: Tab;
  userId: string;
  name: string;
  eventId: string;
  eventTitle: string;
  isTeam: boolean;
  teamId: string | null;
  milestoneId: string;
  milestoneOrder: number;
  milestoneLabel: string;
  submissionId: string | null;
  at: Date;
  lateLabel: string | null;
  version: number | null;
  score: number | null;
  overdueRevision?: boolean;
  revisionIn?: boolean;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function formatLateness(submittedAt: Date, dueAt: Date | null): string | null {
  if (!dueAt || submittedAt <= dueAt) return null;
  const diffMin = Math.max(
    1,
    Math.round((submittedAt.getTime() - dueAt.getTime()) / 60_000),
  );
  if (diffMin < 60) return `Terlambat ${diffMin} menit`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `Terlambat ${diffHours} jam`;
  const diffDays = Math.round(diffHours / 24);
  return `Terlambat ${diffDays} hari`;
}

export default async function TasksPage({
  searchParams,
}: PageProps<"/ruang-kerja/tugas">) {
  const user = await requirePermission("assessment:manage");
  const organizationId = user.membership!.organization.id;
  const sp = await searchParams;
  const tab = TABS.find((t) => t.value === param(sp, "tab"))?.value ?? "perlu";
  const q = param(sp, "q").trim().toLowerCase();
  const eventFilter = param(sp, "acara");
  const orderFilter = param(sp, "milestone");
  const now = new Date();

  // Acara pengajar lain hanya dimuat saat dipilih dari kelompok "Acara organisasi".
  const [ownEvents, orgEvents] = await Promise.all([
    db.event.findMany({
      where: {
        organizationId,
        creatorId: user.id,
        status: { in: ["PUBLISHED", "CLOSED"] },
      },
      orderBy: { startsAt: "desc" },
      select: { id: true, title: true },
    }),
    db.event.findMany({
      where: {
        organizationId,
        creatorId: { not: user.id },
        status: { in: ["PUBLISHED", "CLOSED"] },
      },
      orderBy: { startsAt: "desc" },
      select: { id: true, title: true, creator: { select: { name: true } } },
    }),
  ]);
  const orgEvent = orgEvents.find((e) => e.id === eventFilter) ?? null;
  const events = await db.event.findMany({
    where: {
      organizationId,
      status: { in: ["PUBLISHED", "CLOSED"] },
      ...(orgEvent ? { id: orgEvent.id } : { creatorId: user.id }),
    },
    orderBy: { startsAt: "desc" },
    select: {
      id: true,
      title: true,
      startsAt: true,
      participantType: true,
      enrollments: {
        select: {
          userId: true,
          user: { select: { name: true } },
          team: { select: { id: true, name: true } },
        },
      },
      milestones: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          order: true,
          title: true,
          dueAt: true,
          submissions: {
            orderBy: { version: "desc" },
            select: {
              id: true,
              userId: true,
              version: true,
              status: true,
              submittedAt: true,
              grade: { select: { score: true, gradedAt: true } },
              revisionRequest: { select: { createdAt: true, dueAt: true } },
            },
          },
        },
      },
    },
  });

  const rows: Row[] = [];
  for (const ev of events) {
    const started = Boolean(ev.startsAt && ev.startsAt <= now);
    const isTeam = ev.participantType === "TEAM";
    for (const m of ev.milestones) {
      for (const en of ev.enrollments) {
        const latest = m.submissions.find((s) => s.userId === en.userId);
        const base = {
          key: `${m.id}-${en.userId}`,
          userId: en.userId,
          name: en.user.name,
          eventId: ev.id,
          eventTitle: ev.title,
          isTeam,
          teamId: en.team?.id ?? null,
          milestoneId: m.id,
          milestoneOrder: m.order,
          milestoneLabel: `Milestone ${m.order} | ${en.team ? en.team.name : m.title}`,
        };
        if (!latest) {
          if (started)
            rows.push({
              ...base,
              tab: "belum",
              submissionId: null,
              at: m.dueAt ?? ev.startsAt!,
              lateLabel: null,
              version: null,
              score: null,
            });
          continue;
        }
        const overdueRevision =
          latest.status === "REVISION_REQUESTED" && awaitsReview(latest, now);
        const tabOf: Tab =
          latest.status === "GRADED"
            ? "sudah"
            : awaitsReview(latest, now)
              ? "perlu"
              : "menunggu";
        rows.push({
          ...base,
          tab: tabOf,
          submissionId: latest.id,
          at:
            tabOf === "sudah"
              ? (latest.grade?.gradedAt ?? latest.submittedAt)
              : tabOf === "menunggu"
                ? (latest.revisionRequest?.createdAt ?? latest.submittedAt)
                : latest.submittedAt,
          lateLabel:
            latest.version === 1
              ? formatLateness(latest.submittedAt, m.dueAt)
              : null,
          version: latest.version,
          score: latest.grade?.score ?? null,
          overdueRevision,
          revisionIn: latest.status === "SUBMITTED" && latest.version > 1,
        });
      }
    }
  }

  // Kartu ringkasan dan angka tab mengikuti acara, milestone, dan pencarian yang dipilih.
  const scoped = rows.filter(
    (r) =>
      (!q || r.name.toLowerCase().includes(q)) &&
      (!eventFilter || r.eventId === eventFilter) &&
      (!orderFilter || String(r.milestoneOrder) === orderFilter),
  );
  const counts = Object.fromEntries(
    TABS.map((t) => [t.value, scoped.filter((r) => r.tab === t.value).length]),
  ) as Record<Tab, number>;
  const revisionsIn = scoped.filter((r) => r.revisionIn).length;
  const filtered = scoped
    .filter((r) => r.tab === tab)
    .sort((a, b) =>
      tab === "sudah"
        ? b.at.getTime() - a.at.getTime()
        : a.at.getTime() - b.at.getTime(),
    );
  const page = pageOf(sp);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const maxOrder = Math.max(0, ...events.map((e) => e.milestones.length));
  const timeLabel =
    tab === "sudah"
      ? "Dinilai"
      : tab === "menunggu"
        ? "Revisi diminta"
        : tab === "belum"
          ? "Tenggat"
          : "Dikumpulkan";
  const hasFilter = Boolean(q || eventFilter || orderFilter);

  function actionHref(r: Row) {
    if (r.isTeam && r.teamId) {
      return `/ruang-kerja/tugas/${r.eventId}/kelompok/${r.teamId}?m=${r.milestoneOrder}&anggota=${r.userId}`;
    }
    if (r.submissionId) {
      return `/ruang-kerja/tugas/${r.eventId}/nilai/${r.submissionId}`;
    }
    return `/ruang-kerja/tugas/${r.eventId}/belum/${r.milestoneId}/${r.userId}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tugas & Penilaian"
        title="Tugas & penilaian"
        description="Semua pengumpulan tugas dari acara Anda yang perlu ditindaklanjuti, tanpa membuka acara satu per satu. Pilih Acara organisasi di filter acara untuk menilai acara pengajar lain."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={ClipboardCheckIcon}
          label="Perlu dinilai"
          value={counts.perlu - revisionsIn}
        />
        <StatCard
          icon={RotateCcwIcon}
          label="Revisi masuk"
          value={revisionsIn}
        />
        <StatCard
          icon={HourglassIcon}
          label="Menunggu revisi peserta"
          value={counts.menunggu}
        />
        <StatCard
          icon={CalendarClockIcon}
          label="Belum mengumpulkan"
          value={counts.belum}
        />
      </div>

      <SectionCard>
        <div className="flex flex-col gap-3 px-4 pt-4 sm:px-5">
          <LinkTabs
            label="Status tugas"
            active={tab}
            tabs={TABS.map((t) => ({
              value: t.value,
              label: t.label,
              count: counts[t.value],
              href: hrefWith(PATH, sp, {
                tab: t.value === "perlu" ? null : t.value,
                page: null,
              }),
            }))}
          />
          <div className="grid grid-cols-1 gap-3 pb-4 md:grid-cols-[minmax(0,1fr)_12rem] xl:grid-cols-[minmax(12rem,1fr)_minmax(14rem,max-content)_12rem]">
            <div className="md:col-span-2 xl:col-span-1">
              <SearchParamInput
                label="Cari peserta"
                placeholder="Cari nama peserta…"
              />
            </div>
            <SearchParamSelect
              name="acara"
              label="Filter acara"
              options={[
                { value: "semua", label: "Semua acara" },
                ...ownEvents.map((e) => ({ value: e.id, label: e.title })),
              ]}
              triggerClassName="h-auto min-h-11 py-2 whitespace-normal *:data-[slot=select-value]:whitespace-normal"
              contentClassName="w-max max-w-[min(28rem,calc(100vw-2rem))] min-w-(--anchor-width)"
              groups={[
                {
                  label: "Acara organisasi",
                  options: orgEvents.map((e) => ({
                    value: e.id,
                    label: `${e.title} · ${e.creator.name}`,
                  })),
                },
              ]}
            />
            <SearchParamSelect
              name="milestone"
              label="Filter milestone"
              options={[
                { value: "semua", label: "Semua milestone" },
                ...Array.from({ length: maxOrder }, (_, i) => ({
                  value: String(i + 1),
                  label: `Milestone ${i + 1}`,
                })),
              ]}
            />
          </div>
          {eventFilter && (
            <div className="flex items-center justify-between gap-2 border-t border-border py-2.5 text-small">
              <span className="text-muted-foreground">
                {orgEvent
                  ? `Acara milik ${orgEvent.creator.name}. Anda bisa menilai dan meminta revisi; nilai tercatat atas nama Anda.`
                  : "Menampilkan tugas untuk acara terpilih."}
              </span>
              <Link
                href={`${PATH}/${eventFilter}`}
                className={buttonVariants({ variant: "link", size: "sm" })}
              >
                Buka Pantau Progres acara
                <ArrowUpRightIcon aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
        {visible.length === 0 ? (
          tab === "perlu" && !hasFilter ? (
            <EmptyState
              icon={CheckCircle2Icon}
              title="Semua tugas sudah dinilai"
              description="Tidak ada pengumpulan yang menunggu penilaian. Pengumpulan baru dan revisi yang masuk akan muncul di sini."
              className="border-0 py-12"
              action={
                counts.sudah > 0 ? (
                  <Link
                    href={hrefWith(PATH, sp, { tab: "sudah", page: null })}
                    className={buttonVariants({ variant: "secondary" })}
                  >
                    Lihat yang sudah dinilai
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardCheckIcon}
              title={
                hasFilter
                  ? "Tidak ada tugas yang cocok"
                  : "Tidak ada tugas di tab ini"
              }
              description={
                hasFilter
                  ? "Ubah kata kunci pencarian atau filter acara/milestone."
                  : "Tugas yang sesuai dengan status ini akan muncul secara otomatis."
              }
              className="border-0 py-12"
            />
          )
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Acara | Milestone</TableHead>
                  <TableHead>{timeLabel}</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((r) => (
                  <TableRow key={r.key}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption-strong text-primary-600">
                          {initials(r.name)}
                        </span>
                        <span className="text-small-strong text-foreground">
                          {r.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="block text-small-strong text-foreground">
                        {r.eventTitle}
                      </span>
                      <span className="block text-caption text-muted-foreground">
                        {r.milestoneLabel}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block text-small text-foreground">
                        {r.tab === "belum"
                          ? formatDate(r.at)
                          : formatDateTime(r.at)}
                      </span>
                      {r.version && (
                        <span className="block text-caption text-muted-foreground">
                          {r.lateLabel ? (
                            <span className="text-danger-600">
                              {r.lateLabel}
                            </span>
                          ) : (
                            `Versi ${r.version}`
                          )}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {r.tab === "perlu" ? (
                        r.overdueRevision ? (
                          <Badge tone="danger" size="sm">
                            Batas revisi lewat
                          </Badge>
                        ) : (
                          <Badge tone="warning" size="sm">
                            {r.version && r.version > 1
                              ? "Revisi masuk"
                              : "Perlu dinilai"}
                          </Badge>
                        )
                      ) : r.tab === "menunggu" ? (
                        <Badge tone="neutral" size="sm">
                          Menunggu revisi
                        </Badge>
                      ) : r.tab === "sudah" ? (
                        <Badge tone="success" size="sm">
                          Nilai {formatScore(r.score ?? 0)}
                        </Badge>
                      ) : (
                        <Badge tone="danger" size="sm">
                          {r.at < now ? "Lewat tenggat" : "Belum kumpul"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Link
                        href={actionHref(r)}
                        className={buttonVariants({
                          size: "sm",
                          variant:
                            r.tab === "perlu" &&
                            (r.version === 1 || r.overdueRevision)
                              ? "primary"
                              : "secondary",
                        })}
                      >
                        {r.tab === "perlu"
                          ? r.version === 1 || r.overdueRevision
                            ? "Nilai"
                            : "Periksa ulang"
                          : r.tab === "belum" && !orgEvent
                            ? "Ingatkan"
                            : "Rincian"}
                        <ArrowUpRightIcon aria-hidden="true" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {filtered.length > 0 && (
          <ListFooter
            page={page}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            noun={tab === "belum" ? "peserta" : "pengumpulan"}
            perPageNote={`${PAGE_SIZE} data per halaman`}
            labeledButtons
            hrefFor={(p) => hrefWith(PATH, sp, { page: p })}
            alwaysShowPagination
          />
        )}
      </SectionCard>
      <p className="flex items-start gap-2 text-caption text-muted-foreground">
        <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {tab === "belum"
          ? orgEvent
            ? "Menampilkan peserta yang belum mengumpulkan tugas pada milestone terkait. Pengingat hanya bisa dikirim pembuat acara."
            : "Menampilkan peserta yang belum mengumpulkan tugas pada milestone terkait. Klik Ingatkan untuk mengirim pengingat."
          : "Diurutkan dari pengumpulan yang paling lama menunggu. Revisi masuk dibuka lewat Periksa ulang; acara tim membuka Penilaian Kelompok."}
      </p>
    </div>
  );
}
