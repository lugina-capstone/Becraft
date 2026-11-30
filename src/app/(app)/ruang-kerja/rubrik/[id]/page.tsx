import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  LockIcon,
  PencilIcon,
  PlusIcon,
  SparklesIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { param } from "@/app/(app)/_components/href";
import { SectionCard } from "@/app/(app)/_components/section-card";
import { CopyRubricButton } from "@/app/(app)/ruang-kerja/rubrik/_components/copy-rubric-button";
import { DeleteRubricButton } from "@/app/(app)/ruang-kerja/rubrik/_components/delete-rubric-button";
import { loadRubric } from "@/app/(app)/ruang-kerja/rubrik/_components/load-rubric";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SCORE_LEVELS } from "@/components/ui/score-level";
import { eventPhaseLabels } from "@/lib/event-rules";
import { formatDate } from "@/lib/format";
import { canManageRubric } from "@/lib/rubric-access";
import { requireTeacher } from "@/lib/teacher-access";

export const metadata: Metadata = { title: "Detail rubrik" };

const LEVELS = ["level1", "level2", "level3", "level4", "level5"] as const;

export default async function RubricDetailPage({
  params,
  searchParams,
}: PageProps<"/ruang-kerja/rubrik/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { user, organizationId } = await requireTeacher();
  const rubric = await loadRubric(id, organizationId);
  if (!rubric) notFound();

  const updated = param(sp, "diperbarui") === "1";
  const changedSet = new Set(
    param(sp, "ubah")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const changeRows: { label: string; detail: string }[] = [];
  if (changedSet.has("title")) {
    changeRows.push({
      label: "Nama rubrik",
      detail: `Diperbarui menjadi "${rubric.title}".`,
    });
  }
  if (changedSet.has("field")) {
    changeRows.push({
      label: "Kategori bidang",
      detail: `Diperbarui menjadi ${rubric.field.name}.`,
    });
  }
  if (changedSet.has("desc")) {
    changeRows.push({
      label: "Deskripsi",
      detail:
        rubric.description || "Deskripsi rubrik diperbarui dan dikosongkan.",
    });
  }
  rubric.criteria.forEach((c, idx) => {
    if (changedSet.has(`c${idx + 1}`)) {
      changeRows.push({
        label: `Kriteria ${idx + 1} · ${c.name}`,
        detail:
          c.description ||
          "Nama kriteria atau rincian deskripsi skala 1–5 diperbarui.",
      });
    }
  });
  if (changedSet.has("criteria-removed")) {
    changeRows.push({
      label: "Daftar kriteria",
      detail: `Jumlah kriteria disesuaikan menjadi ${rubric.criteria.length} kriteria.`,
    });
  }
  if (updated && changeRows.length === 0) {
    changeRows.push({
      label: "Pengaturan rubrik",
      detail: "Data rubrik disimpan dan siap digunakan pada acara.",
    });
  }

  const maxScore = rubric.criteria.length * 5;
  const sampleScores = rubric.criteria.map((_, idx) =>
    idx === rubric.criteria.length - 1 && rubric.criteria.length > 1 ? 4 : 5,
  );
  const sampleTotal = sampleScores.reduce((a, b) => a + b, 0);
  const sampleConverted =
    maxScore === 0 ? 0 : Math.round((sampleTotal / maxScore) * 100);

  return (
    <div className="flex flex-col gap-6">
      {updated && (
        <section
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-success-200 bg-success-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2Icon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-success-600"
            />
            <div className="flex flex-col gap-0.5">
              <h2 className="text-small-strong text-success-700">
                Perubahan rubrik berhasil disimpan
              </h2>
              <p className="text-small text-label">
                {rubric.title} telah diperbarui ({formatDate(rubric.updatedAt)})
                dan siap digunakan pada acara.
              </p>
            </div>
          </div>
          <Link
            href="/ruang-kerja/rubrik"
            className={buttonVariants({
              variant: "secondary",
              size: "sm",
              className: "w-fit shrink-0",
            })}
          >
            Lihat daftar rubrik
          </Link>
        </section>
      )}

      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/ruang-kerja/rubrik" className="hover:text-foreground">
          Pustaka / Kelola rubrik
        </Link>{" "}
        / {rubric.title}
        {updated ? " / Hasil perubahan" : ""}
      </nav>

      <PageHeader
        eyebrow={`Rubrik penilaian · ${rubric.field.name}`}
        title={
          rubric.version > 1
            ? `${rubric.title} (v${rubric.version})`
            : rubric.title
        }
        description={rubric.description ?? undefined}
        actions={
          <div className="flex flex-wrap gap-2">
            {updated && (
              <Link
                href="/ruang-kerja/acara/baru"
                className={buttonVariants({ variant: "secondary" })}
              >
                <PlusIcon aria-hidden="true" />
                Gunakan di acara
              </Link>
            )}
            <CopyRubricButton rubricId={rubric.id} size="md" />
            {canManageRubric(rubric, user) && (
              <>
                {rubric.locked && (
                  <DeleteRubricButton
                    rubricId={rubric.id}
                    title={rubric.title}
                    usedInEvents={rubric.milestones.length}
                  />
                )}
                <Link
                  href={`/ruang-kerja/rubrik/${rubric.id}/edit`}
                  className={buttonVariants()}
                >
                  <PencilIcon aria-hidden="true" />
                  {rubric.locked
                    ? "Buat versi baru"
                    : updated
                      ? "Edit lagi"
                      : "Edit rubrik"}
                </Link>
              </>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2 text-small text-muted-foreground">
        {updated && (
          <Badge tone="success">
            <SparklesIcon aria-hidden="true" />
            Baru diperbarui
          </Badge>
        )}
        {rubric.locked ? (
          <Badge tone="warning">
            <LockIcon aria-hidden="true" />
            Terkunci · sudah dipakai acara terbit
          </Badge>
        ) : (
          <Badge tone="success">
            <PencilIcon aria-hidden="true" />
            Dapat diedit
          </Badge>
        )}
        <span>
          {rubric.criteria.length} kriteria · skor maks. {maxScore} · dibuat{" "}
          {rubric.creator.name} · diperbarui {formatDate(rubric.updatedAt)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          {updated && changeRows.length > 0 && (
            <SectionCard
              title="Ringkasan perubahan terbaru"
              bodyClassName="gap-2.5 px-4 pb-5 sm:px-5"
            >
              <dl className="flex flex-col divide-y divide-border">
                {changeRows.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0"
                  >
                    <dt className="text-small-strong text-foreground">
                      {item.label}
                    </dt>
                    <dd className="text-small text-muted-foreground">
                      {item.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            </SectionCard>
          )}

          {rubric.criteria.map((criterion, index) => {
            const wasChanged = changedSet.has(`c${index + 1}`);
            return (
              <SectionCard
                key={criterion.id}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    <span>
                      {index + 1}. {criterion.name}
                    </span>
                    {wasChanged && (
                      <Badge tone="primary" size="sm">
                        Diperbarui
                      </Badge>
                    )}
                  </span>
                }
                description={criterion.description ?? undefined}
              >
                <ol className="grid grid-cols-1 gap-2 px-4 pb-5 sm:grid-cols-5 sm:px-5">
                  {LEVELS.map((key, level) => (
                    <li
                      key={key}
                      className="flex flex-col gap-1 rounded-lg border border-border p-3"
                    >
                      <span className="text-caption-strong text-primary-600">
                        {level + 1} · {SCORE_LEVELS[(level + 1) as 1].label}
                      </span>
                      <span className="text-small text-label">
                        {criterion[key]}
                      </span>
                    </li>
                  ))}
                </ol>
              </SectionCard>
            );
          })}
        </div>

        <aside className="flex flex-col gap-4 xl:self-start">
          <SectionCard
            title="Ringkasan rubrik"
            bodyClassName="gap-4 px-4 pb-5 sm:px-5"
          >
            <dl className="grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-center">
              {[
                ["Kriteria", rubric.criteria.length],
                ["Skala skor", "1–5"],
                ["Skor maks.", maxScore],
              ].map(([label, stat]) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <dd className="text-h3 text-foreground">{stat}</dd>
                  <dt className="text-caption text-muted-foreground">
                    {label}
                  </dt>
                </div>
              ))}
            </dl>
            <dl className="flex flex-col gap-2 text-small">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Status edit</dt>
                <dd className="text-small-strong text-foreground">
                  {rubric.locked ? "Terkunci" : "Masih dapat diedit"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Dipakai di acara</dt>
                <dd className="text-small-strong text-foreground">
                  {rubric.events.length} acara
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Disimpan pada</dt>
                <dd className="text-small-strong text-foreground">
                  {formatDate(rubric.updatedAt)}
                  {updated ? " · Baru saja" : ""}
                </dd>
              </div>
            </dl>
          </SectionCard>

          <section className="flex flex-col gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-5">
            <h2 className="text-body-strong text-foreground">
              Simulasi konversi nilai
            </h2>
            <p className="text-small-strong text-primary-600">
              Nilai = (total skor rubrik ÷ {maxScore}) × 100
            </p>
            <p className="text-caption text-muted-foreground">
              Tanpa bobot — semua kriteria bernilai setara.
            </p>
            <div className="flex items-end justify-between gap-3 rounded-lg bg-card p-3.5">
              <div className="flex flex-col">
                <span className="text-small-strong text-foreground">
                  Total skor {sampleTotal} / {maxScore}
                </span>
                <span className="text-caption text-muted-foreground">
                  ({sampleTotal} ÷ {maxScore}) × 100
                </span>
              </div>
              <span className="text-h2 text-primary-600">
                Nilai {sampleConverted}
              </span>
            </div>
          </section>

          <SectionCard
            title="Acara terhubung"
            description={
              rubric.events.length === 0
                ? "Belum dipakai di acara mana pun."
                : `${rubric.events.length} acara memakai rubrik ini.`
            }
          >
            <ul className="flex flex-col gap-2 px-4 pb-5 sm:px-5">
              {rubric.events.map((event) => (
                <li
                  key={event.id}
                  className="flex items-center gap-2 text-small text-label"
                >
                  <CalendarIcon
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span className="min-w-0 flex-1 truncate">{event.title}</span>
                  <Badge tone="neutral">
                    {event.status === "DRAFT"
                      ? eventPhaseLabels.draft
                      : event.status === "ARCHIVED"
                        ? eventPhaseLabels.archived
                        : event.status === "CLOSED"
                          ? eventPhaseLabels.finished
                          : "Terbit"}
                  </Badge>
                </li>
              ))}
            </ul>
          </SectionCard>
        </aside>
      </div>

      <Link
        href="/ruang-kerja/rubrik"
        className={buttonVariants({ variant: "secondary", className: "w-fit" })}
      >
        <ArrowLeftIcon aria-hidden="true" />
        Kembali ke kelola rubrik
      </Link>
    </div>
  );
}
