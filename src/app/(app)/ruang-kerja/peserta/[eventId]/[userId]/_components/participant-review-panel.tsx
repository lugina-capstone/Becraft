"use client";

import { CheckCircle2Icon, LockIcon, SaveIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { saveParticipantReviewAction } from "@/app/(app)/ruang-kerja/peserta/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

/** Panel "Peninjauan guru" & "Catatan internal" pada Detail Data Peserta (#37). */
export function ParticipantReviewPanel({
  eventId,
  milestoneId,
  milestoneOrder,
  userId,
  initialReviewed,
  initialReviewedLabel,
  initialNote,
}: {
  eventId: string;
  milestoneId: string;
  milestoneOrder: number;
  userId: string;
  initialReviewed: boolean;
  initialReviewedLabel: string | null;
  initialNote: string;
}) {
  const [reviewed, setReviewed] = React.useState(initialReviewed);
  const [reviewedLabel, setReviewedLabel] =
    React.useState(initialReviewedLabel);
  const [note, setNote] = React.useState(initialNote);
  const [pending, startTransition] = React.useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveParticipantReviewAction({
        eventId,
        milestoneId,
        userId,
        reviewed,
        internalNote: note,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Catatan peninjauan gagal disimpan.");
        return;
      }
      setReviewedLabel(res.reviewedAt ? "Baru saja" : null);
      toast.success("Catatan peninjauan guru disimpan.");
    });
  }

  return (
    <form
      onSubmit={save}
      className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-h3 text-foreground">Peninjauan guru</h2>
          {reviewed && (
            <Badge tone="success" size="sm">
              <CheckCircle2Icon aria-hidden="true" />
              Sudah ditinjau
            </Badge>
          )}
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5">
          <Checkbox
            checked={reviewed}
            onCheckedChange={(checked) => setReviewed(Boolean(checked))}
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-small-strong text-foreground">
              Tandai respons Milestone {milestoneOrder} sudah ditinjau
            </span>
            <span className="text-caption text-muted-foreground">
              Penandaan berlaku untuk respons Milestone {milestoneOrder} yang
              sedang ditampilkan.
              {reviewedLabel ? ` Terakhir ditandai: ${reviewedLabel}.` : ""}
            </span>
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`internal-note-${milestoneId}`}
            className="text-small-strong text-foreground"
          >
            Catatan internal
          </label>
          <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
            <LockIcon aria-hidden="true" className="size-3" />
            Khusus guru
          </span>
        </div>
        <p className="text-caption text-muted-foreground">
          Hanya terlihat oleh guru. Tidak ditampilkan kepada peserta dan tidak
          disertakan dalam laporan.
        </p>
        <Textarea
          id={`internal-note-${milestoneId}`}
          rows={4}
          maxLength={2000}
          placeholder="Tulis catatan pendampingan atau tindak lanjut untuk peserta…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          <SaveIcon aria-hidden="true" />
          {pending ? "Menyimpan..." : "Simpan catatan"}
        </Button>
      </div>
    </form>
  );
}
