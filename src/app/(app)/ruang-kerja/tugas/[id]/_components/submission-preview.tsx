"use client";

import {
  CheckSquareIcon,
  ExternalLinkIcon,
  EyeIcon,
  GitCompareIcon,
  SquareIcon,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileItem } from "@/components/ui/file-item";
import { WebLink } from "@/components/ui/web-link";
import { formatFileSize } from "@/lib/format";
import type { RevisionFocusPoint } from "@/lib/submission-helpers";
import { cn } from "@/lib/utils";

export type PreviewFile = {
  id: string;
  name: string;
  size: number;
  contentType: string;
};

export type PreviewVersion = {
  id: string;
  version: number;
  submittedAtLabel: string;
  files: PreviewFile[];
  link: string | null;
  text: string | null;
  revisionNote: string | null;
  revisionRequest?: {
    requestedByName: string;
    note: string;
    dueAtLabel: string | null;
    createdAtLabel: string;
    focusPoints: RevisionFocusPoint[];
  } | null;
  grade?: {
    scoreLabel: string;
    graderName: string;
    feedback: string | null;
    scores: { criterionName: string; score: number }[];
  } | null;
};

function FilePreviewCanvas({
  file,
  versionLabel,
}: {
  file: PreviewFile;
  versionLabel: string;
}) {
  const isImage = file.contentType.startsWith("image/");
  const isPdf = file.contentType === "application/pdf";
  if (!isImage && !isPdf) return null;

  return (
    <figure className="flex flex-col gap-2 rounded-xl border border-border bg-muted/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-caption-strong text-label">
          {isPdf ? `Pratinjau PDF · ${versionLabel}` : `Pratinjau ${file.name}`}
        </figcaption>
        <a
          href={`/api/files/${file.id}${isPdf ? "?pratinjau=1" : ""}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-caption text-primary-600 hover:underline"
        >
          Buka di tab baru
          <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
        </a>
      </div>
      {isImage ? (
        /* eslint-disable-next-line @next/next/no-img-element -- URL sementara dari storage privat */
        <img
          src={`/api/files/${file.id}`}
          alt={`Pratinjau ${file.name}`}
          loading="lazy"
          className="max-h-128 w-full rounded-lg bg-card object-contain"
        />
      ) : (
        <iframe
          src={`/api/files/${file.id}?pratinjau=1`}
          title={`Pratinjau PDF ${file.name}`}
          className="h-128 w-full rounded-lg border border-border bg-card"
        />
      )}
    </figure>
  );
}

/** Kartu bukti pekerjaan dengan pratinjau PDF/gambar inline, bandingkan v1 (#18), & ceklis perbaikan. */
export function SubmissionPreview({
  latest,
  previous,
}: {
  latest: PreviewVersion;
  previous?: PreviewVersion | null;
}) {
  const [selectedId, setSelectedId] = React.useState<string | null>(
    latest.files[0]?.id ?? null,
  );
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [checkedPoints, setCheckedPoints] = React.useState<
    Record<number, boolean>
  >({});

  const activeFile =
    latest.files.find((f) => f.id === selectedId) ?? latest.files[0] ?? null;
  const structuredFocusPoints = previous?.revisionRequest?.focusPoints ?? [];
  const focusPoints: RevisionFocusPoint[] =
    structuredFocusPoints.length > 0
      ? structuredFocusPoints
      : previous?.revisionRequest?.note
        ? [{ title: previous.revisionRequest.note }]
        : [];

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-h3 text-foreground">Bukti pekerjaan</h2>
            <Badge tone="neutral" size="sm">
              Versi {latest.version}
            </Badge>
          </div>
          <span className="text-caption text-muted-foreground">
            {latest.submittedAtLabel} WIB
          </span>
        </div>

        {latest.files.length > 0 && (
          <div className="flex flex-col gap-2">
            {latest.files.map((file) => {
              const selected = activeFile?.id === file.id;
              const previewable =
                file.contentType === "application/pdf" ||
                file.contentType.startsWith("image/");
              return (
                <div
                  key={file.id}
                  className={cn(
                    "rounded-xl transition-colors",
                    selected &&
                      latest.files.length > 1 &&
                      "ring-2 ring-primary-300",
                  )}
                >
                  <FileItem
                    name={file.name}
                    meta={`${formatFileSize(file.size)}${selected && previewable ? " · Sedang ditampilkan" : ""}`}
                    kind={
                      file.contentType.startsWith("image/") ? "image" : "file"
                    }
                    action={
                      <div className="flex items-center gap-1">
                        {previewable && latest.files.length > 1 && (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant={selected ? "secondary" : "ghost"}
                            aria-label={`Tampilkan pratinjau ${file.name}`}
                            onClick={() => setSelectedId(file.id)}
                          >
                            <EyeIcon aria-hidden="true" />
                          </Button>
                        )}
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Buka ${file.name}`}
                          nativeButton={false}
                          render={
                            <a
                              href={`/api/files/${file.id}`}
                              target="_blank"
                              rel="noreferrer"
                            />
                          }
                        >
                          <ExternalLinkIcon aria-hidden="true" />
                        </Button>
                      </div>
                    }
                  />
                </div>
              );
            })}
          </div>
        )}

        {latest.link && (
          <WebLink
            href={latest.link}
            className="truncate text-small text-primary-600 underline"
          />
        )}

        {latest.text && (
          <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/30 p-3.5">
            <span className="text-caption-strong text-muted-foreground">
              Catatan peserta
            </span>
            <p className="text-small whitespace-pre-line text-label">
              {latest.text}
            </p>
          </div>
        )}

        {latest.revisionNote && (
          <div className="flex flex-col gap-1 rounded-xl border border-primary-100 bg-primary-50/70 p-3.5 text-small">
            <span className="text-caption-strong text-primary-700">
              Catatan perubahan peserta
            </span>
            <p className="whitespace-pre-line text-label">
              {latest.revisionNote}
            </p>
          </div>
        )}

        {previous && (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitCompareIcon
                  aria-hidden="true"
                  className="size-4 text-primary-600"
                />
                <div className="flex flex-col">
                  <span className="text-small-strong text-foreground">
                    Bandingkan dengan versi {previous.version}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {previous.grade
                      ? `Nilai ${previous.grade.scoreLabel} · `
                      : ""}
                    Riwayat sebelum revisi · {previous.submittedAtLabel} WIB
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCompareOpen((v) => !v)}
              >
                {compareOpen
                  ? `Tutup versi ${previous.version}`
                  : `Buka versi ${previous.version}`}
              </Button>
            </div>
            {compareOpen && (
              <div className="flex flex-col gap-3 border-t border-border pt-3">
                {previous.files.map((file) => (
                  <div key={file.id} className="flex flex-col gap-2">
                    <FileItem
                      name={file.name}
                      meta={formatFileSize(file.size)}
                      kind={
                        file.contentType.startsWith("image/") ? "image" : "file"
                      }
                      action={
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Buka ${file.name}`}
                          nativeButton={false}
                          render={
                            <a
                              href={`/api/files/${file.id}`}
                              target="_blank"
                              rel="noreferrer"
                            />
                          }
                        >
                          <ExternalLinkIcon aria-hidden="true" />
                        </Button>
                      }
                    />
                    <FilePreviewCanvas
                      file={file}
                      versionLabel={`Versi ${previous.version}`}
                    />
                  </div>
                ))}
                {previous.link && (
                  <WebLink
                    href={previous.link}
                    className="truncate text-small text-primary-600 underline"
                  />
                )}
                {previous.text && (
                  <p className="text-small whitespace-pre-line text-label">
                    {previous.text}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeFile && (
          <FilePreviewCanvas
            file={activeFile}
            versionLabel={`Versi ${latest.version}`}
          />
        )}

        {latest.grade && (
          <div className="flex flex-col gap-2 rounded-xl bg-muted p-4 text-small">
            <p className="text-small-strong text-foreground">
              Nilai {latest.grade.scoreLabel} · dinilai{" "}
              {latest.grade.graderName}
            </p>
            <ul className="flex flex-col gap-1 text-label">
              {latest.grade.scores.map((s) => (
                <li key={s.criterionName} className="flex justify-between">
                  <span>{s.criterionName}</span>
                  <span>{s.score} / 5</span>
                </li>
              ))}
            </ul>
            {latest.grade.feedback && (
              <p className="border-t border-border pt-2 whitespace-pre-line text-label">
                {latest.grade.feedback}
              </p>
            )}
          </div>
        )}
      </section>

      {focusPoints.length > 0 && !latest.grade && (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-h3 text-foreground">
              Periksa kelengkapan perbaikan
            </h2>
            <p className="text-caption text-muted-foreground">
              Cocokkan setiap poin dengan arahan revisi{" "}
              {previous?.revisionRequest?.createdAtLabel
                ? `tanggal ${previous.revisionRequest.createdAtLabel}`
                : "sebelumnya"}
              .
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {focusPoints.map((fp, idx) => {
              const checked = Boolean(checkedPoints[idx]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() =>
                      setCheckedPoints((prev) => ({
                        ...prev,
                        [idx]: !prev[idx],
                      }))
                    }
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-colors",
                      checked
                        ? "border-success-200 bg-success-50"
                        : "border-border bg-muted/30 hover:bg-muted/60",
                    )}
                  >
                    {checked ? (
                      <CheckSquareIcon
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-success-600"
                      />
                    ) : (
                      <SquareIcon
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      />
                    )}
                    <span className="flex flex-col gap-0.5 text-small">
                      <span
                        className={cn(
                          "font-medium",
                          checked
                            ? "text-success-700 line-through"
                            : "text-foreground",
                        )}
                      >
                        {fp.title}
                      </span>
                      {fp.detail && (
                        <span className="text-caption text-muted-foreground">
                          {fp.detail}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
