"use client";

import {
  PlusIcon,
  RotateCcwIcon,
  SaveIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import {
  gradeSubmissionAction,
  requestRevisionAction,
  saveGradeDraftAction,
} from "@/app/(app)/ruang-kerja/tugas/[id]/nilai/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { milestoneScore } from "@/lib/event-rules";
import { parseWibInput } from "@/lib/format";
import { cn } from "@/lib/utils";

type Criterion = {
  id: string;
  name: string;
  description: string | null;
  levels: string[];
};

export function GradePanel({
  submissionId,
  participantName,
  milestoneLabel,
  heading = "Lembar penilaian",
  criteria,
  kkm,
  canRequestRevision,
  maxRevisionDueAt,
  initialDraft,
}: {
  canRequestRevision: boolean;
  /** Akhir acara sebagai nilai `datetime-local` WIB; batas revisi tidak boleh melewatinya. */
  maxRevisionDueAt?: string;
  submissionId: string;
  participantName: string;
  milestoneLabel?: string;
  heading?: string;
  criteria: Criterion[];
  kkm: number;
  initialDraft?: {
    scores: Record<string, number>;
    feedback: string;
    savedAtLabel: string;
  } | null;
}) {
  const [scores, setScores] = React.useState<Record<string, number>>(
    () => initialDraft?.scores ?? {},
  );
  const [feedback, setFeedback] = React.useState(
    () => initialDraft?.feedback ?? "",
  );
  const [draftLabel, setDraftLabel] = React.useState<string | null>(
    () => initialDraft?.savedAtLabel ?? null,
  );
  const [confirm, setConfirm] = React.useState(false);
  const [revisionOpen, setRevisionOpen] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [focusPoints, setFocusPoints] = React.useState<
    { title: string; detail: string }[]
  >([]);
  const [dueAtInput, setDueAtInput] = React.useState("");
  const [error, setError] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const filled = criteria.filter((c) => scores[c.id]).length;
  const result = milestoneScore(criteria.map((c) => scores[c.id] ?? 0));

  function sendGrade() {
    startTransition(async () => {
      const res = await gradeSubmissionAction(submissionId, {
        scores: criteria.map((c) => ({
          criterionId: c.id,
          score: scores[c.id],
        })),
        feedback: feedback.trim() || undefined,
      });
      setConfirm(false);
      if (res.ok) toast.success(`Nilai ${participantName} terkirim.`);
      else toast.error(res.error ?? "Nilai gagal dikirim.");
    });
  }

  function saveDraft() {
    startTransition(async () => {
      const filledScores = criteria.flatMap((c) =>
        scores[c.id] ? [{ criterionId: c.id, score: scores[c.id]! }] : [],
      );
      const res = await saveGradeDraftAction(submissionId, {
        scores: filledScores,
        feedback: feedback.trim() || undefined,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Draf penilaian gagal disimpan.");
        return;
      }
      if (res.savedAt) {
        setDraftLabel("Baru saja");
        toast.success("Draf penilaian tersimpan. Belum terlihat oleh peserta.");
      } else {
        setDraftLabel(null);
        toast.success("Draf penilaian dikosongkan.");
      }
    });
  }

  function sendRevision() {
    if (note.trim().length < 10) {
      setError("Catatan revisi minimal 10 karakter.");
      return;
    }
    const cleanedFocuses = focusPoints
      .map((fp) => ({
        title: fp.title.trim(),
        detail: fp.detail.trim() || undefined,
      }))
      .filter((fp) => fp.title.length > 0);
    if (cleanedFocuses.some((fp) => fp.title.length < 2)) {
      setError("Setiap judul fokus perbaikan minimal 2 karakter.");
      return;
    }
    const dueAt = dueAtInput ? parseWibInput(dueAtInput) : null;
    if (dueAt && Number.isNaN(dueAt.getTime())) {
      setError("Format batas revisi tidak valid.");
      return;
    }
    setError("");
    startTransition(async () => {
      const res = await requestRevisionAction(submissionId, {
        note,
        focusPoints: cleanedFocuses,
        dueAt: dueAt ? dueAt.toISOString() : null,
      });
      if (res.ok) {
        setRevisionOpen(false);
        toast.success("Permintaan revisi dikirim.");
      } else setError(res.error ?? "Permintaan revisi gagal dikirim.");
    });
  }

  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h2 text-foreground">{heading}</h2>
          {draftLabel && (
            <Badge tone="neutral" size="sm">
              Draf | {draftLabel}
            </Badge>
          )}
        </div>
        <p className="text-small text-muted-foreground">
          Setiap kriteria dinilai 1–5. {filled} dari {criteria.length} kriteria
          terisi.
        </p>
      </div>
      {criteria.map((c, i) => (
        <fieldset key={c.id} className="flex flex-col gap-3">
          <legend className="text-body-strong text-foreground">
            {String(i + 1).padStart(2, "0")} | {c.name}
          </legend>
          {c.description && (
            <p className="text-small text-muted-foreground">{c.description}</p>
          )}
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={scores[c.id] === level}
                aria-label={`${c.name} skor ${level}`}
                onClick={() => setScores((s) => ({ ...s, [c.id]: level }))}
                className={cn(
                  "rounded-lg border py-2.5 text-small-strong transition-colors outline-none focus-visible:shadow-focus-ring",
                  scores[c.id] === level
                    ? "border-primary-500 bg-primary-500 text-inverse"
                    : "border-border text-label hover:bg-muted",
                )}
              >
                {level}
              </button>
            ))}
          </div>
          <ol className="flex flex-col gap-1 text-caption text-muted-foreground">
            {c.levels.map((text, l) => (
              <li
                key={l}
                className={cn(
                  "rounded px-2 py-1",
                  scores[c.id] === l + 1 && "bg-primary-50 text-primary-700",
                )}
              >
                {l + 1} — {text}
              </li>
            ))}
          </ol>
        </fieldset>
      ))}

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4">
        <div className="flex flex-col">
          <span className="text-caption text-label">Skor total</span>
          <span className="text-h2 text-foreground" data-testid="grade-total">
            {result.total} / {result.max}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-caption text-label">Nilai 0–100</span>
          <span
            data-testid="grade-score"
            className={cn(
              "text-h2",
              filled === criteria.length && result.score >= kkm
                ? "text-success-700"
                : "text-primary-600",
            )}
          >
            {result.score}
          </span>
        </div>
        <p className="col-span-2 text-caption text-muted-foreground">
          Nilai = total skor ÷ {result.max} × 100. KKM acara {kkm} dihitung dari
          rata-rata semua milestone.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="grade-feedback"
          className="text-small-strong text-foreground"
        >
          Umpan balik guru
        </label>
        <Textarea
          id="grade-feedback"
          rows={4}
          maxLength={2000}
          placeholder="Tulis umpan balik yang spesifik dan membangun…"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={saveDraft}
            className="flex-1"
          >
            <SaveIcon aria-hidden="true" />
            Simpan draf
          </Button>
          {canRequestRevision && (
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => {
                setError("");
                setRevisionOpen(true);
              }}
              className="flex-1"
            >
              <RotateCcwIcon aria-hidden="true" />
              Minta revisi
            </Button>
          )}
        </div>
        <Button
          type="button"
          disabled={pending || filled < criteria.length}
          onClick={() => setConfirm(true)}
          className="w-full"
        >
          Kirim nilai &amp; umpan balik
          <SendIcon aria-hidden="true" />
        </Button>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Kirim nilai &amp; umpan balik?</AlertDialogTitle>
            <AlertDialogDescription>
              {participantName}
              {milestoneLabel ? ` | ${milestoneLabel}` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/50 p-4 text-small sm:grid-cols-3">
            <div className="flex flex-col justify-between gap-1">
              <dt className="text-caption text-muted-foreground">
                Skor rubrik
              </dt>
              <dd className="text-body-strong text-foreground">
                {result.total} / {result.max}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1">
              <dt className="text-caption text-muted-foreground">
                Nilai (0–100)
              </dt>
              <dd className="text-body-strong text-primary-600">
                {result.score}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1">
              <dt className="text-caption text-muted-foreground">
                Umpan balik
              </dt>
              <dd className="text-small-strong text-foreground">
                {feedback.trim() ? "Terlampir" : "Tidak diisi (opsional)"}
              </dd>
            </div>
          </dl>
          <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5 text-caption text-muted-foreground">
            <span className="text-caption-strong text-foreground">
              Aturan penilaian milestone
            </span>
            <p>
              <strong className="text-label">
                Kirim nilai &amp; umpan balik:
              </strong>{" "}
              Nilai dan catatan terlihat peserta dan tidak dapat diubah. Peserta
              tetap lanjut ke milestone berikutnya.
            </p>
            <p>
              <strong className="text-label">KKM ({kkm}):</strong> Dihitung dari
              nilai akhir (rata-rata semua milestone) setelah seluruh milestone
              dinilai, bukan per milestone.
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>
              Periksa lagi
            </AlertDialogCancel>
            <AlertDialogAction disabled={pending} onClick={sendGrade}>
              {pending ? "Mengirim..." : "Kirim nilai & umpan balik"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={revisionOpen} onOpenChange={setRevisionOpen}>
        <DialogContent className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0 pr-6">
            <DialogTitle>Minta revisi</DialogTitle>
            <DialogDescription>
              {participantName} akan menerima notifikasi dan mengirim versi
              berikutnya.
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="revision-note-input"
                className="text-small-strong text-foreground"
              >
                Catatan revisi *
              </label>
              <Textarea
                id="revision-note-input"
                rows={4}
                maxLength={2000}
                placeholder="Jelaskan bagian yang perlu diperbaiki…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-small-strong text-foreground">
                  Fokus perbaikan (opsional, maks. 3)
                </span>
                {focusPoints.length < 3 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setFocusPoints((prev) => [
                        ...prev,
                        { title: "", detail: "" },
                      ])
                    }
                  >
                    <PlusIcon aria-hidden="true" />
                    Tambah poin
                  </Button>
                )}
              </div>
              {focusPoints.length === 0 ? (
                <p className="text-caption text-muted-foreground">
                  Tambahkan 1–3 butir fokus perbaikan agar peserta melihat
                  daftar cek bernomor 01–03.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {focusPoints.map((fp, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-caption-strong text-primary-600">
                          Fokus {String(idx + 1).padStart(2, "0")}
                        </span>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Hapus fokus ${idx + 1}`}
                          onClick={() =>
                            setFocusPoints((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                        >
                          <Trash2Icon aria-hidden="true" />
                        </Button>
                      </div>
                      <Input
                        aria-label={`Judul fokus perbaikan ${idx + 1}`}
                        maxLength={140}
                        placeholder="Mis. Tambahkan minimal 3 temuan utama"
                        value={fp.title}
                        onChange={(e) =>
                          setFocusPoints((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, title: e.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                      <Input
                        aria-label={`Rincian fokus perbaikan ${idx + 1}`}
                        maxLength={300}
                        placeholder="Rincian singkat (opsional)"
                        value={fp.detail}
                        onChange={(e) =>
                          setFocusPoints((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, detail: e.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="revision-due-input"
                className="text-small-strong text-foreground"
              >
                Batas pengiriman revisi (WIB, opsional)
              </label>
              <Input
                id="revision-due-input"
                type="datetime-local"
                value={dueAtInput}
                max={maxRevisionDueAt}
                onChange={(e) => setDueAtInput(e.target.value)}
              />
              <p className="text-caption text-muted-foreground">
                Jika diisi dan terlewat, peserta tidak dapat mengunggah revisi
                lagi dan Anda tetap dapat menilai versi sebelumnya.
              </p>
            </div>
          </div>
          {error && (
            <p className="shrink-0 text-caption text-danger-600">{error}</p>
          )}
          <DialogFooter className="shrink-0">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setRevisionOpen(false)}
            >
              Batal
            </Button>
            <Button disabled={pending} onClick={sendRevision}>
              {pending ? "Mengirim..." : "Kirim permintaan revisi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
