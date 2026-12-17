import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

type MenuItemIcon = React.ComponentType<{
  className?: string;
  "aria-hidden"?: boolean;
}>;

interface MenuItemProps {
  label: string;
  description?: string;
  icon?: MenuItemIcon;
  chevron?: boolean;
  active?: boolean;
  disabled?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
}

const rowClasses =
  "group flex min-h-11 w-full items-center gap-3 rounded-lg border border-transparent bg-card px-3 py-2.5 text-left text-p1 text-foreground/80 transition-[box-shadow,border-color,background-color,color] duration-200 outline-none hover:text-foreground hover:shadow-[var(--shadow-1)] active:shadow-[var(--shadow-2)] focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none";

const activeClasses =
  "border-primary bg-primary text-primary-foreground hover:text-primary-foreground";

/**
 * A design system menu row: optional icon tile, label, description and
 * chevron, with hover, pressed, focus, active and disabled states. Renders a
 * link when given `href`, otherwise a button.
 */
export function MenuItem({
  label,
  description,
  icon: Icon,
  chevron = false,
  active = false,
  disabled = false,
  href,
  onClick,
  className,
}: MenuItemProps) {
  const classes = cn(rowClasses, active && activeClasses, className);

  const content = (
    <>
      {Icon && (
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors",
            active
              ? "bg-primary-foreground/15 text-primary-foreground ring-primary-foreground/20"
              : "bg-secondary text-foreground ring-border group-hover:bg-foreground group-hover:text-background"
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="text-display block font-semibold tracking-tight">
          {label}
        </span>
        {description && (
          <span
            className={cn(
              "text-p2 block truncate",
              active ? "text-primary-foreground/80" : "text-muted-foreground"
            )}
          >
            {description}
          </span>
        )}
      </span>
      {chevron && <ChevronRight className="size-4 shrink-0" aria-hidden />}
    </>
  );

  if (href && !disabled) {
    return (
      <Link
        href={href}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        data-active={active || undefined}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? "page" : undefined}
      data-active={active || undefined}
      className={classes}
    >
      {content}
    </button>
  );
}
