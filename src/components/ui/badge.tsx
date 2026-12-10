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

function Badge({
  className,
  tone,
  size,
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn(badgeVariants({ tone, size }), className) },
      props,
    ),
    render,
    state: { slot: "badge", tone },
  });
}

export { Badge, badgeVariants };
