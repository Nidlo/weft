import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Shared look for text-entry controls (input, textarea, select trigger):
 * the design system's default, hover, focus, error (`aria-invalid`),
 * success (`data-valid`) and disabled states.
 */
const controlClasses = cn(
  "w-full min-w-0 rounded-md border border-input bg-card text-p3 md:text-p1 transition-[color,box-shadow,border-color] outline-none dark:bg-input/30",
  "placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
  "hover:border-foreground/40",
  "focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40",
  "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
  "data-[valid=true]:border-status-success",
  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground"
);

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        controlClasses,
        "file:text-foreground h-11 px-3.5 py-1 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className
      )}
      {...props}
    />
  );
}

export { Input, controlClasses };
