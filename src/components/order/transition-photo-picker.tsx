"use client";

import { useCallback, useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

const MAX_PHOTOS = 5;
const MAX_SIZE_MB = 10;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface TransitionPhotoPickerProps {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
  /** Says whether photos are needed and who sees them. */
  hint?: string;
}

/**
 * Picker for progress photos a designer attaches when advancing an order
 * status. Holds raw `File[]` in the parent's state; the actual upload
 * happens server-side via the `updateOrderStatus` mutation's
 * `photos: [Upload!]` parameter so a cancelled transition leaves no
 * orphan files on ImageKit. Caps at 5 client-side; the server enforces
 * the same cap as a backstop.
 */
export function TransitionPhotoPicker({
  files,
  onChange,
  disabled = false,
  hint = "Optional. The client sees these on the order timeline.",
}: TransitionPhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (selected: FileList | null) => {
      if (!selected) return;

      const validated: File[] = [];
      for (const file of Array.from(selected)) {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          toast.error(`${file.name} is not a supported image format.`);
          continue;
        }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
          toast.error(`${file.name} exceeds ${MAX_SIZE_MB}MB.`);
          continue;
        }
        validated.push(file);
      }

      if (validated.length === 0) return;

      const combined = [...files, ...validated].slice(0, MAX_PHOTOS);
      if (files.length + validated.length > MAX_PHOTOS) {
        toast.error(`You can attach up to ${MAX_PHOTOS} photos at a time.`);
      }
      onChange(combined);
    },
    [files, onChange]
  );

  const handleRemove = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2" data-testid="transition-photo-picker">
      <div className="flex gap-2 overflow-x-auto">
        {files.map((file, i) => (
          <div
            key={i}
            className="group relative size-20 shrink-0 overflow-hidden rounded-lg"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={URL.createObjectURL(file)}
              alt={`Photo ${i + 1}`}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemove(i)}
              disabled={disabled}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute top-0.5 right-0.5 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:cursor-not-allowed"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}

        {files.length < MAX_PHOTOS && (
          <Button
            type="button"
            variant="outline"
            className="size-20 shrink-0"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
            aria-label="Add photo"
          >
            <ImagePlus className="text-muted-foreground size-5" />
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
        {files.length}/{MAX_PHOTOS} photos. {hint}
      </p>
    </div>
  );
}
