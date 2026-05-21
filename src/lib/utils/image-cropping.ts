/**
 * Canvas-backed crop + rotate that lands a real File on the other side.
 *
 * Why a Canvas and not the browser's built-in <input crop>? There isn't one.
 * react-easy-crop gives us pixel-accurate (x, y, width, height) for the
 * crop window plus a rotation in degrees - all relative to the ORIGINAL
 * image. We replay that on a 2D canvas: render the rotated source onto a
 * scratch surface, then copy the crop rectangle off it. The final blob
 * is wrapped back into a `File` (not a bare `Blob`) so existing Apollo
 * upload mutations - which take `Upload` and expect `instanceof File` on
 * the client side - keep working untouched.
 */

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

const OUTPUT_MIME = "image/jpeg";
const OUTPUT_QUALITY = 0.92;
const OUTPUT_EXT = ".jpg";

/**
 * Load an `<img>` element from a File via a blob URL. The blob URL is
 * revoked immediately after `onload` so we don't leak object URLs - the
 * decoded image stays alive on its own.
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode this image."));
    };
    img.src = url;
  });
}

/**
 * Swap whatever extension a filename has for `.jpg`, preserving the rest.
 * "ama-portrait.png" -> "ama-portrait.jpg". A filename without an
 * extension just gets `.jpg` appended. This keeps the uploaded asset
 * recognisable when the user later sees it in their order history.
 */
function withJpgExtension(name: string): string {
  const lastDot = name.lastIndexOf(".");
  if (lastDot <= 0) {
    return name + OUTPUT_EXT;
  }
  return name.slice(0, lastDot) + OUTPUT_EXT;
}

/**
 * Apply a crop + rotation to a source File and return a new File ready
 * for upload. Throws a friendly error if the browser refuses to decode
 * the source or if the canvas export fails.
 */
export async function getCroppedFile(
  source: File,
  area: CropArea,
  rotation: number
): Promise<File> {
  const img = await loadImage(source);

  // Canvas large enough to hold the rotated source. We render the source
  // centred + rotated onto this scratch surface, THEN copy the crop
  // window off it. Doing the rotation here (not after the crop) means
  // (area.x, area.y) is in "rotated-source" coordinate space - which is
  // exactly what react-easy-crop hands back, so no extra math is needed.
  const rad = (rotation * Math.PI) / 180;
  const safeSize = Math.max(img.width, img.height) * 2;

  const scratch = document.createElement("canvas");
  scratch.width = safeSize;
  scratch.height = safeSize;
  const ctx = scratch.getContext("2d");
  if (!ctx) {
    throw new Error("Couldn't process this image. Please try a different one.");
  }

  ctx.translate(safeSize / 2, safeSize / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);

  // Pixel data of the full rotated frame. We need it because react-
  // easy-crop's (x, y) origin is the TOP-LEFT of the rotated bounding
  // box, not of the scratch canvas. Compute that offset once.
  const data = ctx.getImageData(0, 0, safeSize, safeSize);

  // The rotated source's bounding box - computed by rotating each
  // corner of the original image and finding the AABB.
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const bboxW = img.width * cos + img.height * sin;
  const bboxH = img.width * sin + img.height * cos;
  const bboxOriginX = (safeSize - bboxW) / 2;
  const bboxOriginY = (safeSize - bboxH) / 2;

  const out = document.createElement("canvas");
  out.width = area.width;
  out.height = area.height;
  const outCtx = out.getContext("2d");
  if (!outCtx) {
    throw new Error("Couldn't process this image. Please try a different one.");
  }
  outCtx.putImageData(
    data,
    Math.round(-bboxOriginX - area.x),
    Math.round(-bboxOriginY - area.y)
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    out.toBlob(resolve, OUTPUT_MIME, OUTPUT_QUALITY);
  });
  if (!blob) {
    throw new Error("Couldn't save the edited image. Please try again.");
  }

  return new File([blob], withJpgExtension(source.name), {
    type: OUTPUT_MIME,
    lastModified: Date.now(),
  });
}
