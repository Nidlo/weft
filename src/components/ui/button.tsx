import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Button styles from the design system: 12px radius (pill or square through
 * `shape`), sizes S/M/L at 32/40/52px, and the Primary, Secondary, Outline,
 * Text-only (`ghost`) and Negative types, each with hover, pressed, focused
 * and disabled states.
 */
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-p3 font-normal leading-none transition-[transform,background-color,box-shadow,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:pointer-events-none disabled:text-muted-foreground disabled:shadow-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/85 active:bg-primary/75 shadow-[var(--shadow-1)] hover:shadow-[var(--shadow-2)] disabled:bg-muted",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 active:bg-destructive/80 focus-visible:ring-destructive/40 dark:bg-destructive/70 disabled:bg-muted",
        outline:
          "border border-primary/80 bg-transparent text-foreground hover:bg-secondary active:bg-secondary/70 dark:border-foreground/40 disabled:border-border",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-accent/30 active:bg-accent/45 disabled:bg-muted",
        ghost: "text-foreground hover:bg-secondary active:bg-secondary/70",
        link: "text-primary underline-offset-4 hover:underline",
        negative:
          "border border-background/70 bg-transparent text-background hover:bg-background hover:text-foreground active:bg-background/85",
        // Brand-grade primary: solid ink with a copper halo on hover.
        luxe: "bg-foreground text-background shadow-[var(--shadow-2)] hover:shadow-[var(--shadow-glow)] hover:-translate-y-px",
        "luxe-outline":
          "border border-foreground/80 bg-transparent text-foreground hover:bg-foreground hover:text-background hover:shadow-[var(--shadow-2)] hover:-translate-y-px",
        // Glassy surface button for busy backgrounds.
        glass:
          "surface-glass text-foreground hover:shadow-[var(--shadow-3)] hover:-translate-y-px",
      },
      size: {
        default: "h-10 px-5 has-[>svg]:px-4",
        xs: "h-7 gap-1 px-2.5 text-p2 has-[>svg]:px-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 text-p1 has-[>svg]:px-2.5",
        lg: "h-13 px-6 has-[>svg]:px-5",
        xl: "h-14 px-8 font-semibold has-[>svg]:px-6",
        icon: "size-10",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-13",
      },
      shape: {
        default: "",
        rounded: "rounded-full",
        square: "rounded-none",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "default",
    },
  }
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /**
     * When true the button displays a spinner in place of its leading content,
     * is `disabled`, and sets `aria-busy="true"`. Footprint stays identical so
     * neighbouring elements don't shift on every state flip. Pair with
     * `loadingLabel` to swap the visible text while loading; otherwise the
     * children are rendered alongside the spinner.
     */
    loading?: boolean;
    loadingLabel?: React.ReactNode;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  shape = "default",
  asChild = false,
  loading = false,
  loadingLabel,
  disabled,
  children,
  ...props
}: ButtonProps) {
  // asChild can't host an arbitrary spinner sibling (Slot expects a single
  // child), so when loading we ignore asChild for the spinner overlay and
  // render a real <button>.
  const Comp = asChild && !loading ? Slot : "button";
  const isDisabled = disabled || loading;

  if (loading) {
    return (
      <button
        data-slot="button"
        data-variant={variant}
        data-size={size}
        data-loading="true"
        className={cn(buttonVariants({ variant, size, shape, className }))}
        disabled
        aria-busy="true"
        {...props}
      >
        <Loader2 className="animate-spin" aria-hidden />
        {loadingLabel ?? children}
      </button>
    );
  }

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, shape, className }))}
      disabled={isDisabled}
      {...props}
    >
      {children}
    </Comp>
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
