"use client";

import Image from "next/image";
import { useCallback, useState, useRef } from "react";
import { useMutation } from "@apollo/client/react";
import { ImageIcon, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { useBlueprintStore, type ReferenceImage } from "@/lib/stores/blueprint";
import { UPLOAD_REFERENCE_IMAGE } from "@/lib/graphql/mutations/order";
import type { UploadReferenceImageData } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { cn } from "@/lib/utils";
import { ImageEditor } from "@/components/shared/image-editor";
import { useImageEditor } from "@/lib/hooks/use-image-editor";
import { GroupLabel } from "./step-garment";

const MAX_IMAGES = 5;
const MAX_SIZE_MB = 10;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function StepReferenceImages() {
  const { referenceImages, setField } = useBlueprintStore();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadReferenceImage] = useMutation<UploadReferenceImageData>(
    UPLOAD_REFERENCE_IMAGE
  );
  const editor = useImageEditor();

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files) return;

      const remaining = MAX_IMAGES - referenceImages.length;
      if (remaining <= 0) {
        toast.error(`Maximum ${MAX_IMAGES} images allowed.`);
        return;
      }

      const validFiles: File[] = [];

      for (let i = 0; i < Math.min(files.length, remaining); i++) {
        const file = files[i];

        if (!ACCEPTED_TYPES.includes(file.type)) {
          toast.error(`${file.name}: Only JPEG, PNG, and WebP are accepted.`);
          continue;
        }

        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
          toast.error(`${file.name}: File exceeds ${MAX_SIZE_MB}MB limit.`);
          continue;
        }

        validFiles.push(file);
      }

      if (validFiles.length === 0) return;

      // Editor pass: crop/rotate each file before it goes to the server.
      const editedFiles: File[] = [];
      for (const file of validFiles) {
        const edited = await editor.openEditor(file);
        if (edited === null) {
          if (editedFiles.length === 0) return;
          break;
        }
        editedFiles.push(edited);
      }
      if (editedFiles.length === 0) return;

      setUploading(true);
      const newImages: ReferenceImage[] = [];

      for (const file of editedFiles) {
        try {
          const { data } = await uploadReferenceImage({
            variables: { file },
          });

          if (data?.uploadReferenceImage) {
            newImages.push({
              url: data.uploadReferenceImage.url,
              publicId: data.uploadReferenceImage.publicId,
              name: file.name,
            });
          }
        } catch {
          toast.error(`Failed to upload ${file.name}. Please try again.`);
        }
      }

      if (newImages.length > 0) {
        setField("referenceImages", [...referenceImages, ...newImages]);
      }
      setUploading(false);
    },
    [referenceImages, setField, uploadReferenceImage, editor]
  );

  const handleRemove = (index: number) => {
    const updated = referenceImages.filter((_, i) => i !== index);
    setField("referenceImages", updated);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const isFull = referenceImages.length >= MAX_IMAGES;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <GroupLabel id="reference-images-label">Reference images</GroupLabel>
        <p className="text-p1 text-muted-foreground">
          Upload up to {MAX_IMAGES} images so the designer can see what you have
          in mind.
        </p>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "relative flex min-h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          dragOver
            ? "border-copper bg-copper/5"
            : "border-border hover:border-foreground/30 hover:bg-card/40",
          isFull && "pointer-events-none opacity-60"
        )}
      >
        {uploading ? (
          <p className="text-p1 text-muted-foreground font-medium">
            Uploading...
          </p>
        ) : (
          <>
            <span className="bg-secondary text-foreground flex size-12 items-center justify-center rounded-lg">
              <Upload className="h-5 w-5" aria-hidden />
            </span>
            <p className="text-p1 mt-3 font-medium">
              Drag &amp; drop images, or pick from your device
            </p>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="mt-3"
              disabled={uploading || isFull}
              onClick={() => inputRef.current?.click()}
            >
              Choose files
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              multiple
              aria-label="Upload reference images"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <p className="text-p2 text-muted-foreground mt-2">
              JPEG, PNG, WebP · max {MAX_SIZE_MB}MB each
            </p>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {referenceImages.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {referenceImages.map((img, i) => (
            <div
              key={i}
              className="ring-border relative aspect-square overflow-hidden rounded-xl shadow-(--shadow-1) ring-1"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(i)}
                aria-label={`View ${img.name}`}
                className="focus-visible:ring-ring absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-inset"
              >
                <Image
                  src={img.url}
                  alt={img.name}
                  fill
                  sizes="(max-width: 640px) 33vw, 20vw"
                  className="object-cover"
                />
              </button>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label={`Remove ${img.name}`}
                className="bg-background/80 absolute top-1.5 right-1.5 z-10 size-8 rounded-full shadow-(--shadow-2) backdrop-blur after:absolute after:-inset-1.5"
                onClick={() => handleRemove(i)}
              >
                <X className="size-3.5" aria-hidden />
              </Button>
            </div>
          ))}
        </div>
      )}

      <ImageLightbox
        images={referenceImages.map((img) => ({
          url: img.url,
          caption: img.name,
        }))}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />

      <p className="text-p2 text-muted-foreground flex items-center gap-1.5 font-medium">
        <ImageIcon className="text-copper size-3.5" aria-hidden />
        <span className="text-foreground tabular-nums">
          {referenceImages.length}
        </span>
        <span>/ {MAX_IMAGES} images</span>
      </p>

      <ImageEditor
        file={editor.state.file}
        onConfirm={editor.onConfirm}
        onSkip={editor.onSkip}
        onCancel={editor.onCancel}
      />
    </div>
  );
}
