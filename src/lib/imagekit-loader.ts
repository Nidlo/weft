import type { ImageLoaderProps } from "next/image";

const IMAGEKIT_HOST = "ik.imagekit.io";

/**
 * Custom next/image loader that delegates sizing to ImageKit.
 *
 * Without this, an ImageKit URL like
 * `https://ik.imagekit.io/snad/tr:w-300.../foo.jpg` lands inside
 * Vercel's image optimizer, which re-fetches + re-encodes an already-
 * sized, already-optimized CDN asset - an extra serverless hop per
 * image. With this loader, the browser pulls the CDN URL in one hop
 * AND Next still picks a responsive width from `sizes` for each
 * breakpoint - so we ALSO get sharper images on wide screens and
 * smaller ones on mobile.
 *
 * Non-ImageKit sources (local /public assets, other hosts) flow
 * through unchanged. A Next custom loader is global, so we accept
 * that those few images are served without Next's optimization.
 */
export default function imagekitLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (!src.includes(IMAGEKIT_HOST)) return src;

  // Strip any existing /tr:... segment so we don't chain transforms.
  // The helpers in lib/utils/imagekit.ts sometimes bake one in; the
  // loader's responsive width wins because Next chose it for the
  // actual breakpoint.
  const cleaned = src.replace(/\/tr:[^/]*/, "");

  // ImageKit URLs are `https://ik.imagekit.io/<id>/<path>`. The transform
  // segment goes between the imagekit_id and the path, so we need the
  // SECOND slash after the host (the one separating id from path), not
  // the first (which sits right after `.io`).
  const hostIdx = cleaned.indexOf(IMAGEKIT_HOST);
  if (hostIdx === -1) return src;
  const afterHost = hostIdx + IMAGEKIT_HOST.length;
  const idSlash = cleaned.indexOf("/", afterHost);
  if (idSlash === -1) return src;
  const splitAt = cleaned.indexOf("/", idSlash + 1);
  if (splitAt === -1) return src;

  const before = cleaned.slice(0, splitAt);
  const after = cleaned.slice(splitAt);
  const q = quality ?? 75;

  return `${before}/tr:w-${width},q-${q}${after}`;
}
