"use client";

import { useCallback, useEffect, useState } from "react";
import ReactCrop, { type Crop, type PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { RotateCcw, RotateCw } from "lucide-react";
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
import { getCroppedFile, getRotatedFile } from "@/lib/utils/image-cropping";

interface Props {
  /**
   * The file to edit. When null/undefined the dialog stays closed; pass
   * a File to open the editor on that image.
   */
  file: File | null;
  /**
   * Called with the cropped (and/or rotated) File when the user hits
   * "Use this photo". If the user drew no crop selection, returns the
   * full rotated image so they can ship whatever shape they want with
   * zero forced aspect ratio.
   */
  onConfirm: (file: File) => void;
  /**
   * Called with the ORIGINAL file when the user hits "Skip editing".
   * Bypass any rotation / crop the user may have started.
   */
  onSkip: (file: File) => void;
  /**
   * Called when the user closes / cancels without committing.
   */
  onCancel: () => void;
}

/**
 * Crop + rotate dialog with NO forced aspect ratio. The user picks
 * whatever shape they want (or none) - we used to ship react-easy-crop
 * which only supports fixed-aspect cropping (defaulting to 4/3 even
 * when "free"), and designers complained that uploads were always
 * being trimmed to a shape they didn't choose. react-image-crop allows
 * truly free selection and we honour an "no crop = ship full image"
 * confirm path so users can also just rotate without cropping.
 *
 * Rotation is applied to a working File via canvas before display, so
 * the crop coordinates ReactCrop returns are always in the same space
 * as the pixels the canvas helper crops out - no extra math needed.
 */
export function ImageEditor({ file, onConfirm, onSkip, onCancel }: Props) {
  const [workingFile, setWorkingFile] = useState<File | null>(null);
  const [rotation, setRotation] = useState(0);
  const [crop, setCrop] = useState<Crop | undefined>(undefined);
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | undefined>(
    undefined
  );
  const [processing, setProcessing] = useState(false);

  // Reset state each time a new file shows up so user N's rotation /
  // selection doesn't leak into user N+1's session.
  useEffect(() => {
    setWorkingFile(file);
    setRotation(0);
    setCrop(undefined);
    setCompletedCrop(undefined);
  }, [file]);

  // When the user rotates, re-render the working File via canvas so
  // the cropper's coordinate space stays the same as the pixels we'll
  // ship. Only fires when there's a file AND rotation is non-zero
  // (otherwise we keep the original).
  useEffect(() => {
    if (!file) return;
    if (rotation === 0) {
      setWorkingFile(file);
      return;
    }
    let cancelled = false;
    getRotatedFile(file, rotation)
      .then((rotated) => {
        if (!cancelled) {
          setWorkingFile(rotated);
          // A new rotation invalidates any crop selection drawn on the
          // previous frame.
          setCrop(undefined);
          setCompletedCrop(undefined);
        }
      })
      .catch(() => {
        toast.error("Couldn't rotate that image. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [file, rotation]);

  // Blob URL is derived from the working file so the cropper preview
  // reflects rotations as soon as they complete.
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!workingFile) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(workingFile);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [workingFile]);

  const rotateLeft = useCallback(
    () => setRotation((r) => (r - 90 + 360) % 360),
    []
  );
  const rotateRight = useCallback(() => setRotation((r) => (r + 90) % 360), []);

  const handleConfirm = async () => {
    if (!workingFile) return;
    setProcessing(true);
    try {
      // No crop drawn = ship the full (possibly-rotated) image as-is.
      // This is what "no preferred size" means in practice: the user
      // can rotate but never has to crop.
      if (
        !completedCrop ||
        completedCrop.width === 0 ||
        completedCrop.height === 0
      ) {
        onConfirm(workingFile);
        return;
      }
      const edited = await getCroppedFile(workingFile, {
        x: completedCrop.x,
        y: completedCrop.y,
        width: completedCrop.width,
        height: completedCrop.height,
      });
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
          <DialogTitle className="text-display text-h4">Edit photo</DialogTitle>
        </DialogHeader>

        <div className="bg-muted flex max-h-120 min-h-80 w-full items-center justify-center overflow-hidden p-3">
          {imageUrl && (
            <ReactCrop
              crop={crop}
              onChange={(c) => setCrop(c)}
              onComplete={(c) => setCompletedCrop(c)}
              ruleOfThirds
              className="max-h-full"
            >
              {/* react-image-crop owns layout of this img; using next/image
                  would fight the library. Object-URL preview can't be
                  served by the next/image optimiser either. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="To edit"
                className="max-h-110 max-w-full object-contain"
              />
            </ReactCrop>
          )}
        </div>

        <div className="space-y-3 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                onClick={rotateLeft}
                aria-label="Rotate left"
              >
                <RotateCcw className="size-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                onClick={rotateRight}
                aria-label="Rotate right"
              >
                <RotateCw className="size-4" aria-hidden />
              </Button>
            </div>
            <p className="text-muted-foreground text-p2">
              Drag inside the photo to crop, or just rotate. No shape is forced
              - skip the crop to ship the full image.
            </p>
          </div>
        </div>

        <DialogFooter className="border-border/60 flex flex-row justify-between gap-2 border-t px-5 py-4">
          <DialogClose asChild>
            <Button type="button" variant="ghost" className="h-11">
              Cancel
            </Button>
          </DialogClose>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={handleSkip}
              disabled={processing}
            >
              Skip editing
            </Button>
            <Button
              type="button"
              className="h-11"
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
