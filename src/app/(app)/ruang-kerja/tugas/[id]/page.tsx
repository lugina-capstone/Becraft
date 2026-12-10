import {
  ArrowUpRightIcon,
  ClipboardCheckIcon,
  MessageSquareWarningIcon,
  UsersIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { roleLabels } from "@/lib/rbac";
import Link from "next/link";

import {
  hrefWith,
  PAGE_SIZE,
  pageOf,
  param,
} from "@/app/(app)/_components/href";
import { LinkTabs } from "@/app/(app)/_components/link-tabs";
import {
  SearchParamInput,
  SearchParamSelect,
} from "@/app/(app)/_components/list-controls";
import { ListFooter } from "@/app/(app)/_components/list-footer";
import { SectionCard } from "@/app/(app)/_components/section-card";
import { PhaseBadge } from "@/app/(app)/jelajah/_components/phase-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  MilestoneProgressCell,
  type CellStatus,
} from "@/components/ui/milestone-progress-cell";
import { Progress, ProgressLegend } from "@/components/ui/progress";
import { StatCard } from "@/components/ui/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAssessableEvent } from "@/lib/assessment";
import { db } from "@/lib/db";
import { eventPhase, finalScore } from "@/lib/event-rules";
import { formatDate, formatScore } from "@/lib/format";
import { awaitsReview } from "@/lib/submission-helpers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pantau progres" };

/** Di lebar `md`–`xl` tabel digulir mendatar; kolom Tindakan tetap terlihat. */
const STICKY_ACTION =
  "md:max-xl:sticky md:max-xl:right-0 md:max-xl:border-l md:max-xl:border-border";

const TABS_INDIVIDUAL = [
  { value: "semua", label: "Semua peserta" },
  { value: "perlu", label: "Perlu dinilai" },
  { value: "revisi", label: "Revisi" },
  { value: "belum", label: "Belum mengumpulkan" },
  { value: "survei", label: "Survei belum diisi" },
] as const;

const TABS_TEAM = [
  { value: "semua", label: "Semua kelompok" },
  { value: "perlu", label: "Perlu dinilai" },
  { value: "revisi", label: "Revisi" },
  { value: "belum", label: "Belum mengumpulkan" },
  { value: "survei", label: "Survei belum diisi" },
] as const;

/** Revisi yang masih menunggu unggahan ulang peserta. */
function awaitsParticipant(cell: { status: CellStatus; needsReview: boolean }) {
  return cell.status === "revision" && !cell.needsReview;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function ProgressPage({
  params,
  searchParams,
}: PageProps<"/ruang-kerja/tugas/[id]">) {
  const { id } = await params;
  const { event, isOwner } = await requireAssessableEvent(id);
  const sp = await searchParams;
  const PATH = `/ruang-kerja/tugas/${id}`;
  const isTeam = event.participantType === "TEAM";
  const tabs = isTeam ? TABS_TEAM : TABS_INDIVIDUAL;
  const q = param(sp, "q").trim().toLowerCase();
  const tab = tabs.find((t) => t.value === param(sp, "tab"))?.value ?? "semua";
  const milestoneFilter = param(sp, "m");

  const [milestones, enrollments, creator, teams] = await Promise.all([
    db.milestone.findMany({
      where: { eventId: id },
      orderBy: { order: "asc" },
      select: {
        id: true,
        order: true,
        title: true,
        survey: { select: { responses: { select: { userId: true } } } },
        submissions: {
          orderBy: { version: "desc" },
          select: {
            id: true,
            userId: true,
            version: true,
            status: true,
            submittedAt: true,
            grade: { select: { score: true } },
            revisionRequest: { select: { dueAt: true } },
          },
        },
      },
    }),
    db.enrollment.findMany({
      where: { eventId: id },
      orderBy: [{ team: { name: "asc" } }, { user: { name: "asc" } }],
      select: {
        userId: true,
        user: { select: { name: true, email: true } },
        team: { select: { id: true, name: true, leaderId: true } },
        certificate: { select: { number: true } },
      },
    }),
    db.user.findUnique({
      where: { id: event.creatorId },
      select: { name: true, membership: { select: { role: true } } },
    }),
    isTeam
      ? db.team.findMany({
          where: { eventId: id },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            leaderId: true,
            leader: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const visibleMilestones = milestoneFilter
    ? milestones.filter((m) => String(m.order) === milestoneFilter)
    : milestones;
  const visibleIds = new Set(visibleMilestones.map((m) => m.id));

  const rows = enrollments.map((en) => {
    const cells = milestones.map((m) => {
      const latest = m.submissions.find((s) => s.userId === en.userId) ?? null;
      const surveyPending =
        Boolean(latest && m.survey) &&
        !m.survey!.responses.some((r) => r.userId === en.userId);
      const status: CellStatus = !latest
        ? "empty"
        : latest.status === "GRADED"
          ? "graded"
          : latest.status === "REVISION_REQUESTED"
            ? "revision"
            : "submitted";
      const needsReview = Boolean(latest && awaitsReview(latest));
      return { milestone: m, latest, status, surveyPending, needsReview };
    });
    const submitted = cells.filter((c) => c.latest).length;
    const final = finalScore(
      cells.map((c) =>
        c.status === "graded" && c.latest?.grade ? c.latest.grade.score : null,
      ),
    );
    // Tindakan baris mengikuti milestone yang sedang difilter.
    const shown = cells.filter((c) => visibleIds.has(c.milestone.id));
    const toReview = shown.find((c) => c.needsReview)?.latest;
    const anyLatest = shown.find((c) => c.latest)?.latest;
    // Pengingat hanya untuk milestone kosong pertama peserta; milestone setelahnya masih terkunci.
    const nextEmpty = cells.find((c) => !c.latest)?.milestone ?? null;
    const firstEmpty =
      nextEmpty && visibleIds.has(nextEmpty.id) ? nextEmpty : null;
    return { en, cells, submitted, final, toReview, anyLatest, firstEmpty };
  });

  const totalTasks = rows.length * milestones.length;
  const totalSubmitted = rows.reduce((sum, r) => sum + r.submitted, 0);
  const overall =
    totalTasks === 0 ? 0 : Math.round((totalSubmitted / totalTasks) * 100);
  const ungraded = rows.reduce(
    (sum, r) => sum + r.cells.filter((c) => c.needsReview).length,
    0,
  );
  const revisions = rows.reduce(
    (sum, r) => sum + r.cells.filter(awaitsParticipant).length,
    0,
  );
  const phase = eventPhase(event);

  // Agregasi per kelompok untuk acara tim (#47).
  const teamRows = isTeam
    ? teams.map((team) => {
        const members = rows.filter((r) => r.en.team?.id === team.id);
        const memberCount = members.length;
        const mCells = milestones.map((m, idx) => {
          const memberCells = members.map((r) => r.cells[idx]!);
          const submittedCount = memberCells.filter((c) => c.latest).length;
          const needsReviewCount = memberCells.filter(
            (c) => c.needsReview,
          ).length;
          const revisionCount = memberCells.filter(awaitsParticipant).length;
          const surveyPendingCount = memberCells.filter(
            (c) => c.surveyPending,
          ).length;
          const gradedCount = memberCells.filter(
            (c) => c.status === "graded",
          ).length;
          const state:
            "empty" | "review" | "revision" | "survey" | "graded" | "partial" =
            submittedCount === 0
              ? "empty"
              : needsReviewCount > 0
                ? "review"
                : revisionCount > 0
                  ? "revision"
                  : surveyPendingCount > 0
                    ? "survey"
                    : gradedCount === memberCount && memberCount > 0
                      ? "graded"
                      : "partial";
          return {
            milestone: m,
            submittedCount,
            memberCount,
            needsReviewCount,
            revisionCount,
            surveyPendingCount,
            gradedCount,
            state,
          };
        });
        const completedMilestones = mCells.filter(
          (mc) => mc.memberCount > 0 && mc.submittedCount === mc.memberCount,
        ).length;
        const memberFinals = members.flatMap((m) =>
          m.final === null ? [] : [m.final],
        );
        const avgFinal =
          memberCount > 0 && memberFinals.length === memberCount
            ? memberFinals.reduce((a, b) => a + b, 0) / memberCount
            : null;
        const shownCells = mCells.filter((mc) =>
          visibleIds.has(mc.milestone.id),
        );
        const firstReviewMilestone =
          shownCells.find((mc) => mc.needsReviewCount > 0)?.milestone.order ??
          shownCells.find((mc) => mc.revisionCount > 0)?.milestone.order ??
          visibleMilestones[0]?.order ??
          milestones[0]?.order ??
          1;
        return {
          team,
          members,
          memberCount,
          mCells,
          completedMilestones,
          avgFinal,
          firstReviewMilestone,
        };
      })
    : [];

  const cellIndexes = new Set(visibleMilestones.map((m) => m.id));
  const counts = isTeam
    ? {
        semua: teamRows.length,
        perlu: teamRows.filter((tr) =>
          tr.mCells.some(
            (c) => cellIndexes.has(c.milestone.id) && c.needsReviewCount > 0,
          ),
        ).length,
        revisi: teamRows.filter((tr) =>
          tr.mCells.some(
            (c) => cellIndexes.has(c.milestone.id) && c.revisionCount > 0,
          ),
        ).length,
        belum: teamRows.filter((tr) =>
          tr.mCells.some(
            (c) =>
              cellIndexes.has(c.milestone.id) &&
              c.submittedCount < c.memberCount,
          ),
        ).length,
        survei: teamRows.filter((tr) =>
          tr.mCells.some(
            (c) => cellIndexes.has(c.milestone.id) && c.surveyPendingCount > 0,
          ),
        ).length,
      }
    : {
        semua: rows.length,
        perlu: rows.filter((r) =>
          r.cells.some((c) => cellIndexes.has(c.milestone.id) && c.needsReview),
        ).length,
        revisi: rows.filter((r) =>
          r.cells.some(
            (c) => cellIndexes.has(c.milestone.id) && awaitsParticipant(c),
          ),
        ).length,
        belum: rows.filter((r) =>
          r.cells.some((c) => cellIndexes.has(c.milestone.id) && !c.latest),
        ).length,
        survei: rows.filter((r) =>
          r.cells.some(
            (c) => cellIndexes.has(c.milestone.id) && c.surveyPending,
          ),
        ).length,
      };

  const filteredTeams = teamRows.filter((tr) => {
    if (
      q &&
      !tr.team.name.toLowerCase().includes(q) &&
      !tr.members.some(
        (m) =>
          m.en.user.name.toLowerCase().includes(q) ||
          m.en.user.email.toLowerCase().includes(q),
      )
    )
      return false;
    const scoped = tr.mCells.filter((c) => cellIndexes.has(c.milestone.id));
    if (tab === "perlu") return scoped.some((c) => c.needsReviewCount > 0);
    if (tab === "revisi") return scoped.some((c) => c.revisionCount > 0);
    if (tab === "belum")
      return scoped.some((c) => c.submittedCount < c.memberCount);
    if (tab === "survei") return scoped.some((c) => c.surveyPendingCount > 0);
    return true;
  });

  const filtered = rows.filter((r) => {
    if (
      q &&
      !r.en.user.name.toLowerCase().includes(q) &&
      !r.en.user.email.toLowerCase().includes(q)
    )
      return false;
    const scoped = r.cells.filter((c) => cellIndexes.has(c.milestone.id));
    if (tab === "perlu") return scoped.some((c) => c.needsReview);
    if (tab === "revisi") return scoped.some(awaitsParticipant);
    if (tab === "belum") return scoped.some((c) => !c.latest);
    if (tab === "survei") return scoped.some((c) => c.surveyPending);
    return true;
  });

  const page = pageOf(sp);
  const visibleRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const visibleTeams = filteredTeams.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/ruang-kerja/tugas" className="hover:text-foreground">
          Tugas &amp; Penilaian
        </Link>{" "}
        / {event.title} / Pantau Progres
      </nav>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-display text-foreground">
            {isTeam ? "Pantau progres kelompok" : "Pantau progres peserta"}
          </h1>
          <p className="text-small text-muted-foreground">
            {isTeam
              ? "Lihat perkembangan tiap kelompok, lalu buka kelompok untuk menilai anggotanya."
              : phase === "finished"
                ? "Tinjau pengumpulan, nilai, dan penerbitan sertifikat untuk acara yang sudah berakhir."
                : "Lihat perkembangan tiap milestone dan buka tugas untuk menilai atau memberi revisi."}
          </p>
        </div>
        {isOwner && (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link
              href={`${PATH}/rekap`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Rekap akhir
            </Link>
            <Link
              href={`/ruang-kerja/galeri/${id}`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Galeri karya
            </Link>
          </div>
        )}
      </div>
      {!isOwner && (
        <p className="rounded-xl border border-border bg-muted px-4 py-3 text-small text-label">
          Acara milik {creator?.name ?? "pengajar lain"}. Anda bisa menilai dan
          meminta revisi; nilai tercatat atas nama Anda. Rekap, galeri, dan
          pengingat hanya untuk pembuat acara.
        </p>
      )}

      <section className="flex flex-col gap-4 rounded-2xl bg-primary-50 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2 text-caption text-label">
            <PhaseBadge phase={phase} />
            {milestones.length} milestone | Berurutan
            {isTeam && " | Acara tim"}
          </div>
          <h2 className="text-h2 text-foreground">{event.title}</h2>
          <p className="text-small text-muted-foreground">
            {event.startsAt && event.endsAt
              ? `${formatDate(event.startsAt)} – ${formatDate(event.endsAt)}`
              : "Jadwal belum diatur"}
            {creator
              ? ` | ${roleLabels[creator.membership?.role ?? "GURU"]}: ${creator.name}`
              : ""}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 lg:w-72">
          <div className="flex items-center justify-between">
            <span className="text-small text-label">
              Pengumpulan keseluruhan
            </span>
            <span className="text-h3 text-primary-600">{overall}%</span>
          </div>
          <Progress value={overall} />
          <span className="text-caption text-muted-foreground">
            {totalSubmitted} dari {totalTasks} tugas milestone dikumpulkan
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={UsersIcon}
          tone="neutral"
          label="Peserta terdaftar"
          value={rows.length}
          delta={
            isTeam
              ? `${teams.length} kelompok | maks ${event.maxTeamMembers ?? "–"} anggota`
              : phase === "finished"
                ? `${milestones.length} milestone untuk setiap peserta`
                : "Total peserta dalam acara"
          }
        />
        <StatCard
          icon={ClipboardCheckIcon}
          tone={ungraded > 0 ? "warning" : "neutral"}
          label="Tugas belum dinilai"
          value={ungraded}
          delta="Termasuk revisi terbaru dan revisi lewat batas"
        />
        <StatCard
          icon={MessageSquareWarningIcon}
          tone={revisions > 0 ? "warning" : "neutral"}
          label="Tugas berstatus revisi"
          value={revisions}
          delta="Menunggu unggahan ulang peserta"
        />
      </div>

      <SectionCard
        title={isTeam ? "Progres per kelompok" : "Progres per milestone"}
        description={
          isTeam
            ? "Pilih kelompok untuk menilai setiap anggota sesuai pengumpulannya masing-masing."
            : "Pilih peserta untuk membuka tugas, rubrik penilaian, dan catatan revisi."
        }
      >
        <div className="flex flex-col gap-3 px-4 pb-4 sm:px-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
            <SearchParamInput
              label={isTeam ? "Cari kelompok" : "Cari peserta"}
              placeholder={
                isTeam
                  ? "Cari nama kelompok atau anggota…"
                  : "Cari nama atau email peserta…"
              }
            />
            {milestones.length > 1 && (
              <SearchParamSelect
                name="m"
                label="Filter milestone"
                options={[
                  { value: "semua", label: "Semua milestone" },
                  ...milestones.map((m) => ({
                    value: String(m.order),
                    label: `Milestone ${m.order} | ${m.title}`,
                  })),
                ]}
              />
            )}
          </div>
          <LinkTabs
            className="md:max-xl:flex-wrap md:max-xl:gap-x-4"
            label={isTeam ? "Filter kelompok" : "Filter peserta"}
            active={tab}
            tabs={tabs.map((t) => ({
              value: t.value,
              label: t.label,
              count: counts[t.value],
              href: hrefWith(PATH, sp, {
                tab: t.value === "semua" ? null : t.value,
                page: null,
              }),
            }))}
          />
        </div>

        <div className="overflow-x-auto">
          {isTeam ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kelompok</TableHead>
                  <TableHead>Progres</TableHead>
                  {visibleMilestones.map((m) => (
                    <TableHead key={m.id}>
                      <span className="block">Milestone {m.order}</span>
                      <span className="block max-w-30 truncate font-normal">
                        {m.title}
                      </span>
                    </TableHead>
                  ))}
                  <TableHead>Nilai akhir</TableHead>
                  <TableHead
                    className={cn(
                      "text-center",
                      STICKY_ACTION,
                      "md:max-xl:bg-background",
                    )}
                  >
                    Tindakan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleTeams.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={visibleMilestones.length + 4}
                      className="py-10 text-center text-small text-muted-foreground"
                    >
                      Tidak ada kelompok yang cocok.
                    </TableCell>
                  </TableRow>
                )}
                {visibleTeams.map((tr) => {
                  const leaderFirst =
                    tr.team.leader.name.split(/\s+/)[0] ?? tr.team.leader.name;
                  const teamHasReview = tr.mCells.some(
                    (c) => c.needsReviewCount > 0,
                  );
                  return (
                    <TableRow key={tr.team.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption-strong text-primary-600">
                            {initials(tr.team.leader.name)}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate text-small-strong text-foreground">
                              {tr.team.name}
                            </span>
                            <span className="text-caption text-muted-foreground">
                              {tr.memberCount} anggota | Ketua {leaderFirst}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex w-16 flex-col gap-1">
                          <span className="text-small text-label">
                            {tr.completedMilestones} / {milestones.length}
                          </span>
                          <Progress
                            value={
                              milestones.length === 0
                                ? 0
                                : (tr.completedMilestones / milestones.length) *
                                  100
                            }
                          />
                        </div>
                      </TableCell>
                      {tr.mCells
                        .filter((c) => cellIndexes.has(c.milestone.id))
                        .map((mc) => (
                          <TableCell key={mc.milestone.id}>
                            <Link
                              href={`${PATH}/kelompok/${tr.team.id}?m=${mc.milestone.order}`}
                              className="flex flex-col gap-1 rounded-md p-1 transition-colors hover:bg-muted"
                            >
                              {mc.submittedCount === 0 ? (
                                <span className="text-subtle">—</span>
                              ) : (
                                <>
                                  <span className="text-small-strong text-foreground">
                                    {mc.submittedCount}/{mc.memberCount}
                                  </span>
                                  {mc.state === "review" ? (
                                    <Badge
                                      tone="warning"
                                      size="sm"
                                      className="w-fit"
                                    >
                                      Perlu dinilai
                                    </Badge>
                                  ) : mc.state === "revision" ? (
                                    <Badge
                                      tone="warning"
                                      size="sm"
                                      className="w-fit"
                                    >
                                      Revisi
                                    </Badge>
                                  ) : mc.state === "survey" ? (
                                    <span className="text-caption text-muted-foreground">
                                      Survei belum diisi
                                    </span>
                                  ) : mc.state === "graded" ? (
                                    <Badge
                                      tone="success"
                                      size="sm"
                                      className="w-fit"
                                    >
                                      Sudah dinilai
                                    </Badge>
                                  ) : (
                                    <span className="text-caption text-muted-foreground">
                                      Sebagian kumpul
                                    </span>
                                  )}
                                </>
                              )}
                            </Link>
                          </TableCell>
                        ))}
                      <TableCell>
                        {tr.avgFinal === null ? (
                          <span className="text-caption text-muted-foreground">
                            Menunggu semua milestone
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "text-body-strong",
                              tr.avgFinal >= event.kkm
                                ? "text-success-700"
                                : "text-danger-700",
                            )}
                          >
                            {formatScore(tr.avgFinal)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-center",
                          STICKY_ACTION,
                          "md:max-xl:bg-card",
                        )}
                      >
                        <Link
                          href={`${PATH}/kelompok/${tr.team.id}?m=${tr.firstReviewMilestone}`}
                          className={buttonVariants({
                            size: "sm",
                            variant: teamHasReview ? "primary" : "secondary",
                          })}
                        >
                          Buka
                          <ArrowUpRightIcon aria-hidden="true" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Peserta</TableHead>
                  <TableHead>Progres</TableHead>
                  {visibleMilestones.map((m) => (
                    <TableHead key={m.id}>
                      <span className="block">Milestone {m.order}</span>
                      <span className="block max-w-30 truncate font-normal">
                        {m.title}
                      </span>
                    </TableHead>
                  ))}
                  <TableHead>Nilai akhir</TableHead>
                  <TableHead
                    className={cn(
                      "text-center",
                      STICKY_ACTION,
                      "md:max-xl:bg-background",
                    )}
                  >
                    Tindakan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleRows.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={visibleMilestones.length + 4}
                      className="py-10 text-center text-small text-muted-foreground"
                    >
                      Tidak ada peserta yang cocok.
                    </TableCell>
                  </TableRow>
                )}
                {visibleRows.map((r) => {
                  const target = r.toReview ?? r.anyLatest;
                  return (
                    <TableRow key={r.en.userId}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption-strong text-primary-600">
                            {initials(r.en.user.name)}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate text-small-strong text-foreground">
                              {r.en.user.name}
                            </span>
                            {r.toReview && (
                              <Badge size="sm" className="w-fit">
                                Baru dikumpulkan
                              </Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex w-16 flex-col gap-1">
                          <span className="text-small text-label">
                            {r.submitted} / {milestones.length}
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
                      {r.cells
                        .filter((c) => cellIndexes.has(c.milestone.id))
                        .map((c) => (
                          <TableCell key={c.milestone.id}>
                            {c.latest ? (
                              <Link
                                href={`${PATH}/nilai/${c.latest.id}`}
                                className="block rounded-md hover:bg-muted"
                              >
                                <MilestoneProgressCell
                                  status={c.status}
                                  overdue={
                                    c.status === "revision" && c.needsReview
                                  }
                                  value={
                                    c.status === "graded" && c.latest.grade
                                      ? formatScore(c.latest.grade.score)
                                      : c.status === "submitted"
                                        ? "Dikumpulkan"
                                        : undefined
                                  }
                                  date={
                                    c.surveyPending
                                      ? "Survei belum diisi"
                                      : undefined
                                  }
                                />
                              </Link>
                            ) : (
                              <Link
                                href={`${PATH}/belum/${c.milestone.id}/${r.en.userId}`}
                                className="inline-flex rounded-md px-2 py-1 text-caption text-subtle hover:bg-muted hover:text-foreground"
                                aria-label={`Lihat status belum mengumpulkan ${r.en.user.name} Milestone ${c.milestone.order}`}
                              >
                                —
                              </Link>
                            )}
                          </TableCell>
                        ))}
                      <TableCell>
                        {r.final === null ? (
                          <span className="text-caption text-muted-foreground">
                            Menunggu semua milestone
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "text-body-strong",
                              r.final >= event.kkm
                                ? "text-success-700"
                                : "text-danger-700",
                            )}
                          >
                            {formatScore(r.final)}
                          </span>
                        )}
                        {r.en.certificate && (
                          <Link
                            href={`/sertifikat/${encodeURIComponent(r.en.certificate.number)}`}
                            className="block text-caption text-primary-600 hover:underline"
                          >
                            Lihat sertifikat
                          </Link>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-center",
                          STICKY_ACTION,
                          "md:max-xl:bg-card",
                        )}
                      >
                        {target ? (
                          <Link
                            href={`${PATH}/nilai/${target.id}`}
                            className={buttonVariants({
                              size: "sm",
                              variant: r.toReview ? "primary" : "secondary",
                            })}
                          >
                            {r.toReview ? "Tinjau" : "Rincian"}
                            <ArrowUpRightIcon aria-hidden="true" />
                          </Link>
                        ) : r.firstEmpty ? (
                          <Link
                            href={`${PATH}/belum/${r.firstEmpty.id}/${r.en.userId}`}
                            className={buttonVariants({
                              size: "sm",
                              variant: "secondary",
                            })}
                          >
                            {isOwner ? "Ingatkan" : "Rincian"}
                            <ArrowUpRightIcon aria-hidden="true" />
                          </Link>
                        ) : (
                          <span className="text-caption text-subtle">
                            Belum ada tugas
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="flex flex-col gap-3 px-4 py-4 sm:px-5">
          <ProgressLegend />
          {isTeam && (
            <p className="text-caption text-muted-foreground">
              Angka = anggota yang sudah mengumpulkan | — = belum tersedia.
              Nilai akhir terbit setelah semua milestone dinilai.
            </p>
          )}
          <ListFooter
            page={page}
            pageSize={PAGE_SIZE}
            total={isTeam ? filteredTeams.length : filtered.length}
            noun={isTeam ? "kelompok" : "peserta"}
            labeledButtons
            hrefFor={(p) => hrefWith(PATH, sp, { page: p })}
            alwaysShowPagination
          />
        </div>
      </SectionCard>
      <p className="text-caption text-muted-foreground">
        Milestone berikutnya terbuka setelah tugas dan survei milestone
        sebelumnya selesai. Penilaian guru tidak menghambat peserta.
      </p>
    </div>
  );
}
