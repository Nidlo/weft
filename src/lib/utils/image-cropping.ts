/**
 * Canvas-backed crop that lands a real File on the other side. Designed
 * to receive a crop rectangle in the SAME coordinate space as the image
 * the user was looking at when they drew it - so callers that rotate
 * the source before cropping must pass the already-rotated source here
 * (or rotation = 0). The redesigned editor uses the former approach so
 * coord math stays trivial.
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

function withJpgExtension(name: string): string {
  const lastDot = name.lastIndexOf(".");
  if (lastDot <= 0) return name + OUTPUT_EXT;
  return name.slice(0, lastDot) + OUTPUT_EXT;
}

/**
 * Apply a crop rectangle (in source-pixel space) to a File and return
 * a new File ready for upload. JPEG output; filename extension swapped
 * to .jpg so the asset stays recognisable when the user sees it later.
 */
export async function getCroppedFile(
  source: File,
  area: CropArea
): Promise<File> {
  const img = await loadImage(source);

  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(area.width));
  out.height = Math.max(1, Math.round(area.height));
  const ctx = out.getContext("2d");
  if (!ctx) {
    throw new Error("Couldn't process this image. Please try a different one.");
  }

  ctx.drawImage(
    img,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    out.width,
    out.height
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

/**
 * Rotate a source image by `degrees` (multiples of 90) and return a new
 * File. The editor calls this BEFORE cropping so the user is always
 * cropping the already-rotated visual - keeping crop coordinates and
 * source pixels in the same space.
 */
export async function getRotatedFile(
  source: File,
  degrees: number
): Promise<File> {
  if (((degrees % 360) + 360) % 360 === 0) {
    return source;
  }

  const img = await loadImage(source);
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const w = img.width * cos + img.height * sin;
  const h = img.width * sin + img.height * cos;

  const out = document.createElement("canvas");
  out.width = Math.round(w);
  out.height = Math.round(h);
  const ctx = out.getContext("2d");
  if (!ctx) {
    throw new Error("Couldn't process this image. Please try a different one.");
  }

  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);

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
