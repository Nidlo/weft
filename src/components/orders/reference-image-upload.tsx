"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { UPLOAD_REFERENCE_IMAGE } from "@/lib/graphql/mutations/order";
import type { UploadReferenceImageData } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { ImageEditor } from "@/components/shared/image-editor";
import { useImageEditor } from "@/lib/hooks/use-image-editor";

const MAX_IMAGES = 5;
const MAX_SIZE_MB = 10;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ReferenceImageUploadProps {
  images: string[];
  onChange: (urls: string[]) => void;
  /**
   * Parallel array of ImageKit publicIds matched index-by-index with
   * `images`. Together they let the server delete the asset when the
   * user removes a reference (without the publicId the URL was stuck
   * on ImageKit forever). Optional so existing callers that only need
   * URLs keep working unchanged.
   */
  publicIds?: string[];
  onPublicIdsChange?: (ids: string[]) => void;
}

export function ReferenceImageUpload({
  images,
  onChange,
  publicIds,
  onPublicIdsChange,
}: ReferenceImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadMutation] = useMutation<UploadReferenceImageData>(
    UPLOAD_REFERENCE_IMAGE
  );
  const ids = publicIds ?? [];
  const editor = useImageEditor();

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files) return;

      const remaining = MAX_IMAGES - images.length;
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

      // Walk each picked file through the editor first. Cancel aborts
      // the whole remaining batch so a user backing out doesn't get a
      // surprise upload from later queued images.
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
      const newUrls: string[] = [];
      const newIds: string[] = [];

      for (const file of editedFiles) {
        try {
          const { data } = await uploadMutation({ variables: { file } });
          if (data?.uploadReferenceImage) {
            newUrls.push(data.uploadReferenceImage.url);
            newIds.push(data.uploadReferenceImage.publicId);
          }
        } catch {
          toast.error(`Failed to upload ${file.name}.`);
        }
      }

      if (newUrls.length > 0) {
        onChange([...images, ...newUrls]);
        onPublicIdsChange?.([...ids, ...newIds]);
      }
      setUploading(false);
    },
    [images, ids, onChange, onPublicIdsChange, uploadMutation, editor]
  );

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
    onPublicIdsChange?.(ids.filter((_, i) => i !== index));
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  return (
    <div className="space-y-3">
      {/* Thumbnails */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {images.map((url, i) => (
            <div
              key={i}
              className="ring-border relative aspect-square overflow-hidden rounded-xl shadow-(--shadow-1) ring-1"
            >
              <Image
                src={url}
                alt={`Reference ${i + 1}`}
                fill
                sizes="(max-width: 640px) 33vw, 20vw"
                className="object-cover"
              />
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label={`Remove image ${i + 1}`}
                className="bg-background/80 absolute top-1.5 right-1.5 size-8 rounded-full shadow-(--shadow-2) backdrop-blur after:absolute after:-inset-1.5"
                onClick={() => handleRemove(i)}
              >
                <X className="size-3.5" aria-hidden />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone */}
      {images.length < MAX_IMAGES && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-border hover:border-foreground/30 flex min-h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors"
        >
          {uploading ? (
            <div className="text-p1 text-muted-foreground flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Uploading...
            </div>
          ) : (
            <>
              <ImagePlus
                className="text-muted-foreground mb-2 size-5"
                aria-hidden
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => inputRef.current?.click()}
              >
                Upload reference images
              </Button>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                multiple
                aria-label="Reference image files"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <p className="text-p2 text-muted-foreground mt-2">
                {images.length}/{MAX_IMAGES} - JPEG, PNG, WebP up to{" "}
                {MAX_SIZE_MB}MB
              </p>
            </>
          )}
        </div>
      )}
      <ImageEditor
        file={editor.state.file}
        onConfirm={editor.onConfirm}
        onSkip={editor.onSkip}
        onCancel={editor.onCancel}
      />
    </div>
  );
}
