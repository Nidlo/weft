/**
 * Nidlo palette for image routes. Satori cannot read CSS variables, so the
 * share cards use these values, kept in step with globals.css and the mark in
 * public/icons/icon-192x192.svg.
 */
export const OG_COLORS = {
  bone: "#fbf7f0",
  ink: "#1a1612",
  copper: "#d68a4f",
  muted: "#8a7f6b",
} as const;

/** Ink at the given opacity, for overlays on photos. */
export function inkAlpha(alpha: number): string {
  return `rgba(26, 22, 18, ${alpha})`;
}

/** Bone at the given opacity, for chips on dark surfaces. */
export function boneAlpha(alpha: number): string {
  return `rgba(251, 247, 240, ${alpha})`;
}

export interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 700;
  style: "normal";
}

/**
 * Loads Maven Pro Bold for share-card titles. Returns no fonts when the file
 * cannot be read, so the card still renders in the default sans.
 */
export async function loadDisplayFont(): Promise<OgFont[]> {
  try {
    const res = await fetch(new URL("./maven-pro-700.ttf", import.meta.url));
    if (!res.ok) return [];
    const data = await res.arrayBuffer();
    return [{ name: "Maven Pro", data, weight: 700, style: "normal" }];
  } catch {
    return [];
  }
}
