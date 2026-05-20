import {
  usePreferencesStore,
  type ImageQuality,
} from "@/lib/stores/preferences";

const IMAGEKIT_ENDPOINT =
  process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT ??
  "https://ik.imagekit.io/snad";

const QUALITY_MULTIPLIER: Record<ImageQuality, number> = {
  saver: 0.5,
  standard: 1,
  high: 1.5,
};

export function getImageKitThumbnail(url: string, width = 400): string {
  if (!url.includes("ik.imagekit.io")) return url;

  let path = url.replace(IMAGEKIT_ENDPOINT, "");

  // Strip an existing /tr:... segment so we don't chain transformations
  // (e.g. `tr:w-400,h-400/tr:w-100,h-100/file.jpg`).
  path = path.replace(/^\/tr:[^/]*/, "");

  if (!path.startsWith("/")) path = `/${path}`;

  return `${IMAGEKIT_ENDPOINT}/tr:w-${width},h-${width},c-maintain_ratio,fo-auto${path}`;
}

/**
 * Resolve the rendered thumbnail width for a given base by the user's
 * image-quality preference. Saver halves the requested dimensions
 * (about a quarter the bytes for a square image), high bumps them by
 * 1.5x for sharper rendering on retina / zoom. Standard keeps the
 * caller's value untouched. Returns an integer >= 1.
 */
export function scaleWidthForQuality(
  baseWidth: number,
  quality: ImageQuality
): number {
  return Math.max(1, Math.round(baseWidth * QUALITY_MULTIPLIER[quality]));
}

/**
 * React hook variant of getImageKitThumbnail that honours the user's
 * imageQuality preference. Components should prefer this; the pure
 * helper above stays for non-React callers (edge OG renderer, etc).
 * Null-safe so callers can pass `user.avatarUrl ?? ""` without breaking
 * rules-of-hooks - the hook is always called, just returns undefined
 * when there's no source to transform.
 */
export function useImageThumbnail(
  url: string | null | undefined,
  baseWidth = 400
): string | undefined {
  const quality = usePreferencesStore((s) => s.imageQuality);
  if (!url) return undefined;

  return getImageKitThumbnail(url, scaleWidthForQuality(baseWidth, quality));
}
