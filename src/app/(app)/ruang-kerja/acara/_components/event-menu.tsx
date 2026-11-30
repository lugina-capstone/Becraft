"use client";

import {
  ArchiveIcon,
  BellIcon,
  CalendarClockIcon,
  CircleCheckIcon,
  EllipsisIcon,
  EyeIcon,
  LockIcon,
  PencilIcon,
  PlayIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { ConsequenceList } from "@/app/(app)/_components/info-rows";
import {
  archiveEventAction,
  closeEventAction,
  deleteEventAction,
} from "@/app/(app)/ruang-kerja/acara/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconBox } from "@/components/ui/icon-box";
import { MenuItem } from "@/components/ui/menu-item";
import { Textarea } from "@/components/ui/textarea";
import type { EventStatus } from "@/generated/prisma/enums";
import type { EventPhase } from "@/lib/event-rules";

type Kind = "edit" | "close" | "archive" | "delete" | null;

export type EventMenuProps = {
  id: string;
  title: string;
  status: EventStatus;
  phase?: EventPhase;
  participantCount: number;
  draftStep: number;
  milestoneCount?: number;
  updatedAtLabel?: string;
  endsAtLabel?: string;
};

/** Menu kelola acara di Acara Saya + dialog konfirmasi. */
function EventMenu({
  id,
  title,
  status,
  phase,
  participantCount,
  draftStep,
  milestoneCount,
  updatedAtLabel,
  endsAtLabel,
}: EventMenuProps) {
  const router = useRouter();
  const [dialog, setDialog] = React.useState<Kind>(null);
  const [closeReason, setCloseReason] = React.useState("");
  const [closeError, setCloseError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const isDraft = status === "DRAFT";
  const deleteBlocked = !isDraft && participantCount > 0;

  function openDialog(next: Kind) {
    setCloseReason("");
    setCloseError(null);
    setDialog(next);
  }

  function run(
    action: () => Promise<{ ok?: boolean; error?: string }>,
    message: string,
  ) {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        if (dialog === "close") setCloseError(result.error);
        return void toast.error(result.error);
      }
      toast.success(message);
      setDialog(null);
      setCloseReason("");
      setCloseError(null);
    });
  }

  const dialogs = {
    edit: {
      icon: PencilIcon,
      tone: "warning",
      title: "Edit acara yang sedang berjalan?",
      description: `${title} sudah diikuti ${participantCount} peserta. Perubahan akan langsung terlihat oleh peserta.`,
      items: [
        {
          icon: CircleCheckIcon,
          tone: "success",
          text: "Bisa diubah: judul, deskripsi, arahan, tanggal selesai, dan tenggat milestone yang belum dikumpulkan.",
        },
        {
          icon: LockIcon,
          tone: "warning",
          text: "Terkunci: milestone yang sudah dikumpulkan, rubrik, jenis peserta, dan KKM.",
        },
        {
          icon: BellIcon,
          tone: "info",
          text: "Peserta menerima notifikasi jika tenggat berubah.",
        },
      ],
      confirm: "Lanjut edit",
      danger: false,
      onConfirm: () => {
        setDialog(null);
        router.push(`/ruang-kerja/acara/${id}/ubah`);
      },
    },
    close: {
      icon: LockIcon,
      tone: "warning",
      title: "Tutup acara lebih awal?",
      description: endsAtLabel
        ? `Acara ditutup sebelum tenggat ${endsAtLabel}.`
        : `${title} akan berakhir sekarang.`,
      items: [
        {
          icon: LockIcon,
          tone: "warning",
          text: "Peserta tidak dapat lagi mengumpulkan tugas atau revisi.",
        },
        {
          icon: CircleCheckIcon,
          tone: "success",
          text: "Tugas yang sudah dikumpulkan tetap bisa Anda nilai.",
        },
        {
          icon: BellIcon,
          tone: "info",
          text: "Sertifikat terbit untuk peserta yang mencapai KKM setelah semua milestone dinilai.",
        },
      ],
      confirm: "Tutup acara",
      danger: true,
      onConfirm: () => {
        if (closeReason.trim().length < 10) {
          setCloseError("Alasan penutupan minimal 10 karakter.");
          return;
        }
        setCloseError(null);
        run(
          () => closeEventAction(id, closeReason),
          "Acara ditutup lebih awal.",
        );
      },
    },
    archive: {
      icon: ArchiveIcon,
      tone: "neutral",
      title: `Arsipkan ${title}?`,
      description:
        phase === "finished" || status === "CLOSED"
          ? "Acara yang sudah selesai dapat diarsipkan agar daftar acara tetap rapi."
          : "Acara yang diarsipkan akan disembunyikan dari daftar aktif dan Jelajah, sementara data peserta tetap tersimpan.",
      items: [
        {
          icon: LockIcon,
          tone: "warning",
          text: "Acara disembunyikan dari Jelajah dan daftar aktif.",
        },
        {
          icon: CircleCheckIcon,
          tone: "success",
          text: "Nilai, karya, dan sertifikat peserta tetap tersimpan di portofolio.",
        },
        {
          icon: ArchiveIcon,
          tone: "info",
          text: "Acara yang sudah memiliki peserta tidak dapat dihapus, hanya diarsipkan.",
        },
      ],
      confirm: "Arsipkan",
      danger: false,
      onConfirm: () => run(() => archiveEventAction(id), "Acara diarsipkan."),
    },
    delete: {
      icon: Trash2Icon,
      tone: "danger",
      title: isDraft ? "Hapus draf acara?" : "Hapus acara?",
      description: isDraft
        ? `Draf ${title} beserta seluruh pengaturan milestone yang tersimpan akan dihapus secara permanen.`
        : `${title} akan dihapus permanen beserta milestone dan pengaturannya.`,
      items: [
        {
          icon: Trash2Icon,
          tone: "danger",
          text: "Tindakan ini tidak dapat dibatalkan.",
        },
      ],
      confirm: isDraft ? "Ya, hapus draf" : "Hapus",
      danger: true,
      onConfirm: () =>
        run(
          () => deleteEventAction(id),
          isDraft ? "Draf dihapus." : "Acara dihapus.",
        ),
    },
  } as const;
  const active = dialog ? dialogs[dialog] : null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Kelola ${title}`}
          render={<Button variant="secondary" size="icon-sm" />}
        >
          <EllipsisIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          {isDraft ? (
            <MenuItem
              icon={PlayIcon}
              label="Lanjutkan draf"
              description={`Langkah ${draftStep} dari 5`}
              onClick={() =>
                router.push(`/ruang-kerja/acara/${id}/edit?step=${draftStep}`)
              }
            />
          ) : (
            <>
              {status === "PUBLISHED" && (
                <>
                  <MenuItem
                    icon={PencilIcon}
                    label="Edit acara"
                    description="Hanya bagian yang belum berjalan"
                    onClick={() => openDialog("edit")}
                  />
                  <MenuItem
                    icon={CalendarClockIcon}
                    label="Perpanjang tenggat milestone"
                    onClick={() =>
                      router.push(`/ruang-kerja/acara/${id}/ubah#milestone`)
                    }
                  />
                </>
              )}
              <MenuItem
                icon={status === "ARCHIVED" ? EyeIcon : UsersIcon}
                label={
                  status === "ARCHIVED" ? "Lihat rincian" : "Lihat peserta"
                }
                onClick={() =>
                  router.push(
                    status === "ARCHIVED"
                      ? `/ruang-kerja/acara/${id}`
                      : `/ruang-kerja/peserta?acara=${id}`,
                  )
                }
              />
              {status !== "ARCHIVED" && (
                <MenuItem
                  icon={EyeIcon}
                  label="Pantau progres"
                  onClick={() => router.push(`/ruang-kerja/tugas/${id}`)}
                />
              )}
              {status !== "ARCHIVED" && <DropdownMenuSeparator />}
              {status === "PUBLISHED" && (
                <MenuItem
                  icon={LockIcon}
                  label="Tutup acara lebih awal"
                  onClick={() => openDialog("close")}
                />
              )}
              {status !== "ARCHIVED" && (
                <MenuItem
                  icon={ArchiveIcon}
                  label="Arsipkan acara"
                  description="Sembunyikan dari Jelajah"
                  onClick={() => openDialog("archive")}
                />
              )}
            </>
          )}
          <MenuItem
            icon={Trash2Icon}
            label={isDraft ? "Hapus draf" : "Hapus acara"}
            description={
              deleteBlocked ? "Tidak bisa: sudah ada peserta" : undefined
            }
            danger
            disabled={deleteBlocked}
            onClick={() => openDialog("delete")}
          />
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={active !== null}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        {active && (
          <DialogContent showCloseButton={false} className="sm:max-w-md">
            <DialogHeader>
              <IconBox icon={active.icon} tone={active.tone} size="md" />
              <DialogTitle>{active.title}</DialogTitle>
              <DialogDescription>{active.description}</DialogDescription>
            </DialogHeader>
            {dialog === "delete" && isDraft ? (
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/50 p-3.5">
                <span className="text-small-strong text-foreground">
                  {title}
                </span>
                <span className="text-caption text-muted-foreground">
                  {milestoneCount ?? 0} milestone tersimpan
                  {updatedAtLabel ? ` · Diperbarui ${updatedAtLabel}` : ""}
                </span>
              </div>
            ) : (
              <ConsequenceList items={[...active.items]} />
            )}
            {dialog === "close" && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`close-reason-${id}`}
                  className="text-small-strong text-foreground"
                >
                  Alasan penutupan <span className="text-danger-500">*</span>
                </label>
                <Textarea
                  id={`close-reason-${id}`}
                  rows={3}
                  maxLength={500}
                  placeholder="Contoh: Jadwal sekolah berubah karena ujian akhir semester."
                  value={closeReason}
                  onChange={(e) => {
                    setCloseReason(e.target.value);
                    if (closeError) setCloseError(null);
                  }}
                  aria-invalid={Boolean(closeError)}
                />
                {closeError ? (
                  <p role="alert" className="text-caption text-danger-600">
                    {closeError}
                  </p>
                ) : (
                  <p className="text-caption text-muted-foreground">
                    Alasan ini akan dikirim ke notifikasi peserta terdaftar.
                  </p>
                )}
              </div>
            )}
            <DialogFooter className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setDialog(null)}>
                Batal
              </Button>
              <Button
                variant={active.danger ? "danger" : "primary"}
                disabled={pending}
                onClick={active.onConfirm}
              >
                <active.icon aria-hidden="true" />
                {active.confirm}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

export { EventMenu };
