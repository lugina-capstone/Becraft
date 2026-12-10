import { cn } from "@/lib/utils";

/** Keadaan kosong: judul, keterangan, dan aksi opsional. */
function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-h3 text-foreground">{title}</p>
        {description && (
          <p className="text-body text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export { EmptyState };
