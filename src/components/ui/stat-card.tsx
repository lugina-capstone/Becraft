import { cn } from "@/lib/utils";

const deltaTone = {
  primary: "text-success-700",
  success: "text-success-700",
  warning: "text-warning-700",
  neutral: "text-muted-foreground",
} as const;

type StatCardProps = {
  /** Nada keterangan `delta`. */
  tone?: keyof typeof deltaTone;
  label: string;
  value: React.ReactNode;
  delta?: React.ReactNode;
  /** Varian ringkas untuk baris statistik yang padat. */
  compact?: boolean;
  className?: string;
};

/** Kartu statistik: label, angka, dan keterangan opsional. */
function StatCard({
  label,
  value,
  delta,
  tone,
  compact,
  className,
}: StatCardProps) {
  const t = tone ?? "primary";
  return (
    <div
      data-slot="stat-card"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4.5 shadow-sm",
        compact && "gap-2 rounded-xl p-3.5",
        className,
      )}
    >
      <p className="truncate text-small-medium text-muted-foreground">
        {label}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <p className={cn("text-foreground", compact ? "text-h2" : "text-stat")}>
          {value}
        </p>
        {delta && (
          <span className={cn("pb-1 text-caption-strong", deltaTone[t])}>
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}

export { StatCard };
