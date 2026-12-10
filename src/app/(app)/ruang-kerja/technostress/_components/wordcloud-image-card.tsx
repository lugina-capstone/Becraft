"use client";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface WordCloudImageCardProps {
  title: string;
  src?: string | null;
  isLoading?: boolean;
  headerClass: string;
  titleClass: string;
  badgeTone: "danger" | "primary" | "success" | "neutral";
  badgeLabel: string;
  emptyMessage?: string;
  className?: string;
}

export function WordCloudImageCard({
  title,
  src,
  isLoading,
  headerClass,
  titleClass,
  badgeTone,
  badgeLabel,
  emptyMessage = "Data belum cukup untuk membuat Word Cloud kategori ini.",
  className,
}: WordCloudImageCardProps) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg border-l-4 px-3.5 py-2",
          headerClass,
        )}
      >
        <span className={cn("text-small-strong", titleClass)}>{title}</span>
        <Badge filled tone={badgeTone} size="sm">
          {badgeLabel}
        </Badge>
      </div>
      {isLoading ? (
        <div
          aria-busy="true"
          aria-label={`Memuat ${title}`}
          className="rounded-xl border border-border bg-card p-3"
        >
          <Skeleton shape="block" className="h-52 w-full rounded-lg" />
        </div>
      ) : src ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={title}
            className="h-auto w-full rounded-lg object-contain"
          />
        </div>
      ) : (
        <div className="flex min-h-56 items-center justify-center rounded-xl border border-dashed border-border p-6 text-center text-body text-muted-foreground">
          {emptyMessage}
        </div>
      )}
    </div>
  );
}
