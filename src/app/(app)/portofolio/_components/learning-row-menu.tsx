"use client";

import {
  BookOpenIcon,
  CheckCircle2Icon,
  InfoIcon,
  MoreHorizontalIcon,
} from "lucide-react";
import Link from "next/link";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Menu tindakan tambahan per baris pada tabel Riwayat belajar. */
export function LearningRowMenu({
  materialId,
  title,
  completed,
}: {
  materialId: string;
  title: string;
  completed: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Opsi lainnya untuk ${title}`}
        className="inline-flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-input bg-card text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:shadow-focus-ring"
      >
        <MoreHorizontalIcon aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem
          nativeButton={false}
          render={<Link href={`/materi/${materialId}`} />}
        >
          <BookOpenIcon aria-hidden="true" />
          {completed ? "Buka ruang belajar" : "Lanjutkan belajar"}
        </DropdownMenuItem>
        <DropdownMenuItem
          nativeButton={false}
          render={<Link href={`/jelajah/materi/${materialId}`} />}
        >
          <InfoIcon aria-hidden="true" />
          Lihat detail materi
        </DropdownMenuItem>
        {completed && (
          <DropdownMenuItem
            nativeButton={false}
            render={<Link href={`/materi/${materialId}/selesai`} />}
          >
            <CheckCircle2Icon aria-hidden="true" />
            Lihat ringkasan selesai
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
