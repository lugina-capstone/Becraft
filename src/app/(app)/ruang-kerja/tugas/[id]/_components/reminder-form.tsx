"use client";

import { BellRingIcon, CheckCircle2Icon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import {
  sendSurveyReminderAction,
  sendTaskReminderAction,
} from "@/app/(app)/ruang-kerja/tugas/[id]/nilai/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/** Form kirim pengingat tugas (#23) atau pengingat survei (#24) ke notifikasi peserta. */
export function ReminderForm({
  kind,
  eventId,
  milestoneId,
  milestoneOrder,
  userId,
  participantFirstName,
  defaultMessage,
  compact = false,
}: {
  kind: "task" | "survey";
  eventId: string;
  milestoneId: string;
  milestoneOrder: number;
  userId: string;
  participantFirstName: string;
  defaultMessage: string;
  compact?: boolean;
}) {
  const [message, setMessage] = React.useState(defaultMessage);
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const action =
        kind === "task" ? sendTaskReminderAction : sendSurveyReminderAction;
      const res = await action({
        eventId,
        milestoneId,
        userId,
        message,
      });
      if (!res.ok) {
        setError(res.error ?? "Pengingat gagal dikirim.");
        toast.error(res.error ?? "Pengingat gagal dikirim.");
        return;
      }
      setSent(true);
      toast.success(
        kind === "task"
          ? `Pengingat tugas terkirim ke ${participantFirstName}.`
          : `Pengingat survei terkirim ke ${participantFirstName}.`,
      );
    });
  }

  const inputId = `${kind}-reminder-${milestoneId}-${userId}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="text-small-strong text-foreground"
          >
            {kind === "task" ? "Pesan pengingat *" : "Pesan pengingat"}
          </label>
          {sent && (
            <Badge tone="success" size="sm">
              <CheckCircle2Icon aria-hidden="true" />
              Pengingat terkirim
            </Badge>
          )}
        </div>
        <Textarea
          id={inputId}
          rows={compact ? 3 : 4}
          maxLength={1000}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={Boolean(error)}
        />
        {error && (
          <p role="alert" className="text-caption text-danger-600">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-caption text-muted-foreground">
          {kind === "task"
            ? `Pengingat masuk ke notifikasi ${participantFirstName} dan terhubung ke tugas milestone ${milestoneOrder}.`
            : `Pengingat masuk ke notifikasi peserta dan terhubung ke survei milestone ${milestoneOrder}.`}
        </p>
        <Button
          type="submit"
          variant={kind === "task" ? "primary" : "secondary"}
          size={compact ? "sm" : "md"}
          disabled={pending}
          className="w-fit shrink-0"
        >
          <BellRingIcon aria-hidden="true" />
          {pending
            ? "Mengirim..."
            : kind === "task"
              ? "Kirim pengingat"
              : "Kirim pengingat survei"}
        </Button>
      </div>
    </form>
  );
}
