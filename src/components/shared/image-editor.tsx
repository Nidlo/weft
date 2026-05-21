"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import { RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { getCroppedFile } from "@/lib/utils/image-cropping";

interface Props {
  /**
   * The file to edit. When null/undefined the dialog stays closed; pass
   * a File to open the editor on that image. The parent controls the
   * lifecycle - we never hold onto the file between sessions.
   */
  file: File | null;
  /**
   * Optional fixed aspect ratio. 1 forces square (avatars). Leave
   * undefined for free crop (portfolios / references / chat / etc).
   */
  aspect?: number;
  /**
   * Called with the cropped+rotated File when the user hits "Use this".
   */
  onConfirm: (file: File) => void;
  /**
   * Called with the ORIGINAL file when the user hits "Skip editing" -
   * they're happy with the photo as-is and want to fast-track it.
   */
  onSkip: (file: File) => void;
  /**
   * Called when the user closes / cancels without committing. Parent
   * should treat this as "abort this image" (and, if there's a queue,
   * abort the whole batch).
   */
  onCancel: () => void;
}

/**
 * Lightweight crop + rotate + zoom modal. Deliberately no filters, no
 * colour adjustments, no painting - the goal is "trim the photo to
 * what I actually want before it ships," not Photoshop in the browser.
 */
export function ImageEditor({
  file,
  aspect,
  onConfirm,
  onSkip,
  onCancel,
}: Props) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [processing, setProcessing] = useState(false);
  const croppedAreaRef = useRef<Area | null>(null);

  // Reset cropper state every time a new file shows up so user N's
  // edit doesn't leak into user N+1's. Without this a rotated photo
  // would stay rotated when the next image opens.
  useEffect(() => {
    if (file) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      croppedAreaRef.current = null;
    }
  }, [file]);

  // Blob URL is held in state so it survives re-renders; revoked when
  // the file changes or the editor unmounts to avoid leaking object
  // URLs (the source File itself can be GC'd after).
  const imageUrl = useMemo(() => {
    if (!file) return null;
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const handleCropComplete = useCallback((_: Area, areaPixels: Area) => {
    croppedAreaRef.current = areaPixels;
  }, []);

  const rotateLeft = () => setRotation((r) => (r - 90 + 360) % 360);
  const rotateRight = () => setRotation((r) => (r + 90) % 360);

  const handleConfirm = async () => {
    if (!file || !croppedAreaRef.current) return;
    setProcessing(true);
    try {
      const edited = await getCroppedFile(
        file,
        croppedAreaRef.current,
        rotation
      );
      onConfirm(edited);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Couldn't save the edited image. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleSkip = () => {
    if (!file) return;
    onSkip(file);
  };

  const open = file !== null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <DialogContent
        className="max-w-2xl gap-0 p-0 sm:max-w-3xl"
        aria-describedby={undefined}
      >
        <DialogHeader className="px-5 pt-5">
          <DialogTitle>Edit photo</DialogTitle>
        </DialogHeader>

        {/* Crop surface. Fixed-height so the dialog doesn't jump when
            different image sizes load; react-easy-crop fits the source
            inside this box. */}
        <div className="bg-muted relative h-[60vh] max-h-120 w-full overflow-hidden">
          {imageUrl && (
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={aspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={handleCropComplete}
              showGrid
              objectFit="contain"
            />
          )}
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <ZoomOut className="text-muted-foreground h-4 w-4 shrink-0" />
            <Slider
              value={[zoom]}
              min={1}
              max={3}
              step={0.05}
              onValueChange={(v) => setZoom(v[0] ?? 1)}
              aria-label="Zoom"
              className="flex-1"
            />
            <ZoomIn className="text-muted-foreground h-4 w-4 shrink-0" />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={rotateLeft}
                aria-label="Rotate left"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={rotateRight}
                aria-label="Rotate right"
              >
                <RotateCw className="h-4 w-4" aria-hidden />
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              Drag to reposition. Pinch or use the slider to zoom.
            </p>
          </div>
        </div>

        <DialogFooter className="border-border/60 flex flex-row justify-between gap-2 border-t px-5 py-4">
          <DialogClose asChild>
            <Button type="button" variant="ghost" size="sm">
              Cancel
            </Button>
          </DialogClose>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSkip}
              disabled={processing}
            >
              Skip editing
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirm}
              loading={processing}
              disabled={processing}
            >
              Use this photo
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
