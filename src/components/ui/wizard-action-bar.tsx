import { cn } from "@/lib/utils";

/** Bilah aksi wizard sticky di bawah: Kembali, info langkah, Simpan draf, Lanjut. */
function WizardActionBar({
  step,
  total,
  back,
  align = "between",
  children,
  className,
}: {
  step: number;
  total: number;
  back?: React.ReactNode;
  /** `end`: semua tombol rata kanan tanpa info langkah (Figma wizard Materi). */
  align?: "between" | "end";
  /** Aksi di kanan, mis. Simpan draf + Lanjut. */
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="wizard-action-bar"
      className={cn(
        "sticky bottom-0 z-20 flex flex-wrap items-center gap-3 border-t border-border bg-card px-4 py-4 shadow-atas sm:px-8 lg:px-12",
        className,
      )}
    >
      {align === "between" && back}
      {align === "between" ? (
        <p className="min-w-0 flex-1 text-small text-subtle">
          Langkah {step} dari {total}
        </p>
      ) : (
        <p className="sr-only">
          Langkah {step} dari {total}
        </p>
      )}
      <div
        className={cn(
          "flex w-full gap-3 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none",
          align === "end" && "flex-wrap sm:ml-auto",
        )}
      >
        {align === "end" && back}
        {children}
      </div>
    </div>
  );
}

export { WizardActionBar };
