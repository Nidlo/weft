import * as React from "react";

import { cn } from "@/lib/utils";

type Variant = "logo" | "wordmark" | "wordmark-tagline";

interface Props {
  variant?: Variant;
  /** Pixel height of the mark; width auto-scales. */
  size?: number;
  /** Pause the looping idle animation (e.g. inside dense lists). */
  static?: boolean;
  className?: string;
}

const TAGLINE = "Where every stitch begins.";
const TAGLINE_DISPLAY = "WHERE EVERY STITCH BEGINS.";

/**
 * Nidlo brand wordmark - needle + thread + type.
 *
 * The needle stitches across the wordmark on mount: thread enters from the
 * left, pulls taut, and the type fades in beneath it. Idle, the needle
 * floats and the eye of the needle catches a soft copper shimmer.
 *
 * Respects `prefers-reduced-motion`: drops to a static composition with
 * type fading in, no looping motion.
 */
export function NidloMark({
  variant = "wordmark",
  size = 32,
  static: isStatic = false,
  className,
}: Props) {
  // Entrance + idle run via CSS classes (see globals.css) instead of
  // motion/react, so the brand mark stays off the critical-path bundle
  // (it renders on every route via the splash + header). prefers-reduced-
  // motion is honored by the global override in globals.css.
  const animate = !isStatic;

  if (variant === "logo") {
    return (
      <svg
        height={size}
        width={size}
        viewBox="0 0 48 48"
        aria-label="Nidlo"
        className={cn("text-foreground", className)}
        fill="none"
      >
        <NeedleAndThread animate={animate} />
      </svg>
    );
  }

  // Wordmark: needle on the left, "Nidlo" wordtype to its right.
  // SVG width is generous so the entrance thread has room.
  const wordWidth = variant === "wordmark-tagline" ? 220 : 180;
  return (
    <svg
      height={size}
      viewBox={`0 0 ${wordWidth} 48`}
      aria-label={
        variant === "wordmark-tagline" ? `Nidlo - ${TAGLINE}` : "Nidlo"
      }
      className={cn("text-foreground", className)}
      fill="none"
    >
      <NeedleAndThread animate={animate} />
      <g className={animate ? "nidlo-anim-word" : undefined}>
        <text
          x="56"
          y="32"
          fontFamily="var(--font-fraunces, var(--font-geist-sans))"
          fontWeight="600"
          fontSize="26"
          fill="currentColor"
          letterSpacing="-0.01em"
        >
          Nidlo
        </text>
        {variant === "wordmark-tagline" && (
          <text
            x="56"
            y="44"
            fontFamily="var(--font-geist-sans)"
            fontWeight="500"
            fontSize="8"
            fill="var(--muted-foreground)"
            letterSpacing="0.08em"
          >
            {TAGLINE_DISPLAY}
          </text>
        )}
      </g>
    </svg>
  );
}

/**
 * The shared logomark glyph used by both `logo` and `wordmark` variants.
 * On mount, the thread draws in (dashoffset → 0), then the needle slides
 * along its path. Idle, the eye of the needle catches a soft shimmer.
 */
function NeedleAndThread({ animate }: { animate: boolean }) {
  return (
    <g>
      {/* Thread loop - fades in on mount (CSS) */}
      <path
        className={animate ? "nidlo-anim-thread" : undefined}
        d="M 4 30 C 8 18, 18 14, 28 22 C 34 27, 38 30, 42 30"
        stroke="var(--copper)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="3 3"
        fill="none"
      />
      {/* Needle body - slides into place (CSS) */}
      <g className={animate ? "nidlo-anim-needle" : undefined}>
        {/* Needle shaft */}
        <line
          x1="14"
          y1="38"
          x2="40"
          y2="14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Needle tip */}
        <path d="M 40 14 L 44 10 L 42 16 Z" fill="currentColor" />
        {/* Eye of the needle - copper, catches the shimmer (CSS idle pulse) */}
        <ellipse
          className={animate ? "nidlo-anim-eye" : undefined}
          cx="15.5"
          cy="36.5"
          rx="2.4"
          ry="1.2"
          transform="rotate(-45 15.5 36.5)"
          stroke="var(--copper)"
          strokeWidth="1.8"
          fill="none"
        />
      </g>
    </g>
  );
}
