import { cn } from "@/lib/utils";
import { CircleCheckIcon, CircleDashedIcon, ClockIcon } from "lucide-react";

type CellStatus = "graded" | "submitted" | "revision" | "empty";

const STATUS = {
  graded: {
    icon: CircleCheckIcon,
    color: "text-success-500",
    label: "Sudah dinilai",
  },
  submitted: {
    icon: ClockIcon,
    color: "text-primary-500",
    label: "Menunggu dinilai",
  },
  revision: { icon: ClockIcon, color: "text-warning-500", label: "Revisi" },
  empty: {
    icon: CircleDashedIcon,
    color: "text-subtle",
    label: "Belum kumpul",
  },
} as const;

/** Sel progres per milestone di tabel Pantau Progres. */
function MilestoneProgressCell({
  status,
  value,
  date,
  overdue = false,
  className,
}: {
  status: CellStatus;
  /** Nilai atau keterangan utama, mis. "86" atau "Dikumpulkan". */
  value?: string;
  date?: string;
  /** Revisi yang melewati batas kirim ulang dan kembali perlu dinilai. */
  overdue?: boolean;
  className?: string;
}) {
  const { icon: Icon, color, label } = STATUS[status];
  const isOverdueRevision = status === "revision" && overdue;
  return (
    <div className={cn("flex w-30 flex-col gap-1.25", className)}>
      <div className="flex items-center gap-1.75">
        <Icon
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0",
            isOverdueRevision ? "text-danger-500" : color,
          )}
        />
        <span className="text-body text-label">
          {value ??
            (status === "revision"
              ? isOverdueRevision
                ? "Lewat batas"
                : "Menunggu perbaikan"
              : label)}
        </span>
      </div>
      {status === "revision" ? (
        <>
          <span
            className={cn(
              "w-fit rounded-sm px-1.75 py-0.75 text-caption-strong",
              isOverdueRevision
                ? "bg-danger-50 text-danger-700"
                : "bg-warning-100 text-warning-700",
            )}
          >
            {isOverdueRevision ? "Batas revisi lewat" : "Revisi"}
          </span>
          {date && (
            <span className="text-caption text-muted-foreground">{date}</span>
          )}
        </>
      ) : (
        <span className="text-caption text-muted-foreground">
          {date ?? label}
        </span>
      )}
    </div>
  );
}

export { MilestoneProgressCell, type CellStatus };
