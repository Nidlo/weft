import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * The design system's type scale (`text-h0` to `text-h4`, `text-p1` to
 * `text-p4`) is registered as font sizes, so merging one with a text colour
 * keeps both instead of dropping the colour.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["h0", "h1", "h2", "h3", "h4", "p1", "p2", "p3", "p4"] },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
