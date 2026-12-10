import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:shrink-0",
  {
    variants: {
      tone: {
        primary: "text-primary-600",
        neutral: "text-muted-foreground",
        success: "text-success-700",
        warning: "text-warning-700",
        danger: "text-danger-700",
      },
      size: {
        md: "gap-1 text-caption-strong [&>svg]:size-3",
        sm: "gap-0.75 text-caption-s [&>svg]:size-2.5",
      },
    },
    defaultVariants: {
      tone: "primary",
      size: "md",
    },
  },
);

const FILLED_TONE = {
  primary: "bg-primary-50",
  neutral: "bg-muted text-label",
  success: "bg-success-50",
  warning: "bg-warning-50",
  danger: "bg-danger-50",
} as const;

const FILLED_SIZE = { md: "px-2 py-0.5", sm: "px-1.5 py-px" } as const;

function Badge({
  className,
  tone,
  size,
  filled,
  render,
  ...props
}: useRender.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /** Pil berlatar warna; hanya untuk dasbor analitik. */
    filled?: boolean;
  }) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(
          badgeVariants({ tone, size }),
          filled && "rounded-full",
          filled && FILLED_TONE[tone ?? "primary"],
          filled && FILLED_SIZE[size ?? "md"],
          className,
        ),
      },
      props,
    ),
    render,
    state: { slot: "badge", tone },
  });
}

export { Badge, badgeVariants };
