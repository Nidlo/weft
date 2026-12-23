import { cn } from "@/lib/utils";

type Shape =
  | "circle"
  | "arch-up"
  | "arch-down"
  | "arch-left"
  | "arch-right"
  | "quarter-tl"
  | "quarter-br"
  | null;
type Tone = "ink" | "copper" | "soft";

interface Cell {
  shape: Shape;
  tone?: Tone;
}

const SHAPE_CLASS: Record<NonNullable<Shape>, string> = {
  circle: "rounded-full",
  "arch-up": "rounded-t-full",
  "arch-down": "rounded-b-full",
  "arch-left": "rounded-l-full",
  "arch-right": "rounded-r-full",
  "quarter-tl": "rounded-tl-full",
  "quarter-br": "rounded-br-full",
};

const TONE_CLASS: Record<Tone, string> = {
  ink: "bg-foreground",
  copper: "bg-copper",
  soft: "bg-copper/20",
};

const GRID: Cell[] = [
  { shape: "arch-left", tone: "ink" },
  { shape: "arch-right", tone: "ink" },
  { shape: "arch-left", tone: "ink" },
  { shape: "arch-right", tone: "ink" },
  { shape: null },
  { shape: null },
  { shape: "quarter-br", tone: "copper" },
  { shape: "arch-down", tone: "soft" },
  { shape: "circle", tone: "soft" },
  { shape: "arch-down", tone: "ink" },
  { shape: "arch-up", tone: "soft" },
  { shape: "arch-up", tone: "ink" },
  { shape: "arch-right", tone: "soft" },
  { shape: null },
  { shape: "quarter-tl", tone: "ink" },
  { shape: "circle", tone: "copper" },
  { shape: "circle", tone: "soft" },
  { shape: "quarter-tl", tone: "ink" },
  { shape: "arch-up", tone: "soft" },
  { shape: "quarter-tl", tone: "ink" },
];

const STRIP: Cell[] = [
  { shape: "arch-left", tone: "ink" },
  { shape: "arch-right", tone: "ink" },
  { shape: "circle", tone: "soft" },
  { shape: "quarter-br", tone: "copper" },
  { shape: "arch-up", tone: "ink" },
  { shape: "circle", tone: "soft" },
  { shape: "quarter-tl", tone: "ink" },
];

/**
 * Decorative block of design system shapes (circles, arches and quarters)
 * in ink and copper, drawn in CSS so it costs no image or script. `compact`
 * renders a single short strip for small screens.
 */
export function HeroPattern({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const cells = compact ? STRIP : GRID;

  return (
    <div
      aria-hidden="true"
      data-testid="hero-pattern"
      className={cn(
        "grid",
        compact ? "grid-cols-7 gap-1.5" : "w-full max-w-md grid-cols-4 gap-2",
        className
      )}
    >
      {cells.map((cell, i) => (
        <span
          key={i}
          className={cn(
            "aspect-square",
            cell.shape && SHAPE_CLASS[cell.shape],
            cell.tone && TONE_CLASS[cell.tone]
          )}
        />
      ))}
    </div>
  );
}
