import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import {
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  BanIcon,
  InfoIcon,
  type LucideIcon,
} from "lucide-react";

const alertVariants = cva(
  "flex w-full items-start gap-2.5 rounded-lg border p-3.5 [&>svg]:mt-px [&>svg]:size-4.5 [&>svg]:shrink-0",
  {
    variants: {
      tone: {
        info: "border-border text-primary-700",
        danger: "border-border text-danger-700",
        warning: "border-border text-warning-700",
        success: "border-border text-success-700",
        neutral: "border-border text-foreground",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

const ICONS: Record<
  NonNullable<VariantProps<typeof alertVariants>["tone"]>,
  LucideIcon
> = {
  info: InfoIcon,
  danger: CircleXIcon,
  warning: ClockIcon,
  success: CircleCheckIcon,
  neutral: BanIcon,
};

const FILLED: Record<keyof typeof ICONS, string> = {
  info: "border-primary-200 bg-primary-50",
  danger: "border-danger-200 bg-danger-50",
  warning: "border-warning-200 bg-warning-50",
  success: "border-success-200 bg-success-50",
  neutral: "bg-muted",
};

/** Alert di dalam halaman: Info/Bahaya/Warning/Sukses. */
function Alert({
  className,
  tone = "info",
  icon,
  title,
  filled,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> &
  VariantProps<typeof alertVariants> & {
    icon?: LucideIcon;
    title?: React.ReactNode;
    /** Latar berwarna; hanya untuk dasbor analitik. */
    filled?: boolean;
  }) {
  const Icon = icon ?? ICONS[tone ?? "info"];
  return (
    <div
      data-slot="alert"
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        alertVariants({ tone }),
        filled && FILLED[tone ?? "info"],
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="text-body-strong">{title}</p>}
        {children && <div className="text-small">{children}</div>}
      </div>
    </div>
  );
}

export { Alert, alertVariants };
