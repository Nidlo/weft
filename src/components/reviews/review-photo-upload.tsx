"use client";

import { useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { ImageEditor } from "@/components/shared/image-editor";
import { useImageEditor } from "@/lib/hooks/use-image-editor";

const MAX_PHOTOS = 3;
const MAX_SIZE_MB = 10;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ReviewPhotoUploadProps {
  files: File[];
  onChange: (files: File[]) => void;
}

export function ReviewPhotoUpload({ files, onChange }: ReviewPhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const editor = useImageEditor();

  const handleFiles = useCallback(
    async (selected: FileList | null) => {
      if (!selected) return;

      const validated: File[] = [];
      for (const file of Array.from(selected)) {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          toast.error(`${file.name} is not a supported image format.`);
          continue;
        }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
          toast.error(`${file.name} exceeds ${MAX_SIZE_MB}MB limit.`);
          continue;
        }
        validated.push(file);
      }

      const newFiles: File[] = [];
      for (const file of validated) {
        const edited = await editor.openEditor(file);
        if (edited === null) break;
        newFiles.push(edited);
      }
      if (newFiles.length === 0) return;

      const combined = [...files, ...newFiles].slice(0, MAX_PHOTOS);
      if (files.length + newFiles.length > MAX_PHOTOS) {
        toast.error(`Maximum ${MAX_PHOTOS} photos allowed.`);
      }
      onChange(combined);
    },
    [files, onChange, editor]
  );

  const handleRemove = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2 overflow-x-auto">
        {files.map((file, i) => (
          <div
            key={i}
            className="relative size-20 shrink-0 overflow-hidden rounded-lg"
          >
            {/* Local File preview via createObjectURL - unoptimisable by next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={URL.createObjectURL(file)}
              alt={`Photo ${i + 1}`}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemove(i)}
              aria-label={`Remove photo ${i + 1}`}
              className="bg-ink/70 text-bone focus-visible:ring-ring absolute top-1 right-1 flex size-8 items-center justify-center rounded-full outline-none focus-visible:ring-2"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}

        {files.length < MAX_PHOTOS && (
          <Button
            type="button"
            variant="outline"
            className="size-20 shrink-0"
            onClick={() => inputRef.current?.click()}
            aria-label="Add photo"
          >
            <ImagePlus className="text-muted-foreground size-5" aria-hidden />
          </Button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <p className="text-muted-foreground text-p2">
        {files.length}/{MAX_PHOTOS} photos (optional)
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
