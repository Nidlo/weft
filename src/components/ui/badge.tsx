import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/lib/utils";

/**
 * Tag from the design system: a pill with a soft fill, optionally bordered.
 * The status variants (neutral, info, success, warning, error) carry the
 * shared status colours; the label text always states the status so colour
 * is never the only signal.
 */
const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border border-transparent px-2.5 py-1 text-p2 font-medium leading-none w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary:
          "bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        ghost: "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        link: "text-primary underline-offset-4 [a&]:hover:underline",
        neutral: "bg-muted text-muted-foreground",
        info: "bg-status-info-soft text-status-info-fg",
        success: "bg-status-success-soft text-status-success-fg",
        warning: "bg-status-warning-soft text-status-warning-fg",
        error: "bg-status-error-soft text-status-error-fg",
      },
      bordered: {
        true: "border-current/40",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      bordered: false,
    },
  }
);

function Badge({
  className,
  variant = "default",
  bordered = false,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant, bordered }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
