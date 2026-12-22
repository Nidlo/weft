"use client";

import { useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { ImagePlus, Loader2, Send, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UPLOAD_REFERENCE_IMAGE } from "@/lib/graphql/mutations/order";
import type { UploadReferenceImageData } from "@/types/graphql";
import { cn } from "@/lib/utils";
import { ImageEditor } from "@/components/shared/image-editor";
import { useImageEditor } from "@/lib/hooks/use-image-editor";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

interface ChatInputProps {
  onSend: (body?: string, mediaUrl?: string) => Promise<void>;
  sending?: boolean;
}

export function ChatInput({ onSend, sending }: ChatInputProps) {
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pendingImage, setPendingImage] = useState<{
    file: File;
    previewUrl: string;
  } | null>(null);
  const [caption, setCaption] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [uploadImage] = useMutation<UploadReferenceImageData>(
    UPLOAD_REFERENCE_IMAGE
  );
  const editor = useImageEditor();

  const handleSend = async () => {
    const body = text.trim();
    if (!body) return;
    // Clear optimistically, but restore + toast on failure so the user
    // doesn't silently lose a typed message when the network drops.
    setText("");
    try {
      await onSend(body);
    } catch {
      setText(body);
      toast.error("Couldn't send your message. Please try again.");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (pendingImage) {
        handleSendImage();
      } else {
        handleSend();
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileRef.current) fileRef.current.value = "";

    if (file.size > MAX_FILE_SIZE) {
      toast.error("Image must be under 5MB.");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Only image files are allowed.");
      return;
    }

    const edited = await editor.openEditor(file);
    if (edited === null) return;

    const previewUrl = URL.createObjectURL(edited);
    setPendingImage({ file: edited, previewUrl });
    setCaption("");
  };

  const handleCancelImage = () => {
    if (pendingImage) {
      URL.revokeObjectURL(pendingImage.previewUrl);
    }
    setPendingImage(null);
    setCaption("");
  };

  const handleSendImage = async () => {
    if (!pendingImage) return;

    setUploading(true);
    try {
      const result = await uploadImage({
        variables: { file: pendingImage.file },
      });
      const url = result.data?.uploadReferenceImage.url;
      if (url) {
        await onSend(caption.trim() || undefined, url);
      }
    } catch {
      toast.error("Failed to upload image.");
    } finally {
      setUploading(false);
      handleCancelImage();
    }
  };

  const disabled = sending || uploading;

  const editorPortal = (
    <ImageEditor
      file={editor.state.file}
      onConfirm={editor.onConfirm}
      onSkip={editor.onSkip}
      onCancel={editor.onCancel}
    />
  );

  // Image preview mode - Telegram-style preview with caption input
  if (pendingImage) {
    return (
      <>
        {editorPortal}
        <div className="border-border/60 bg-background/70 supports-backdrop-filter:bg-background/55 border-t backdrop-blur-xl backdrop-saturate-150">
          <div className="px-3 pt-3 sm:px-4">
            <div className="relative inline-block">
              {/* Object-URL preview can't be served by next/image's optimiser. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingImage.previewUrl}
                alt="Preview"
                className="ring-border max-h-48 rounded-xl object-contain ring-1"
              />
              {uploading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="bg-scrim/70 text-on-scrim absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl backdrop-blur-sm"
                >
                  <Loader2 className="size-6 animate-spin" aria-hidden />
                  <span className="text-p2 font-semibold tracking-[0.16em] uppercase">
                    Uploading...
                  </span>
                </div>
              )}
              {!uploading && (
                <Button
                  variant="secondary"
                  size="icon-sm"
                  aria-label="Remove attached image"
                  className="ring-background absolute -top-2 -right-2 size-7 rounded-full shadow-[var(--shadow-2)] ring-2 after:absolute after:-inset-2"
                  onClick={handleCancelImage}
                >
                  <X className="size-3.5" aria-hidden />
                </Button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 sm:p-4">
            <Input
              placeholder="Add a caption..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              className="flex-1"
              autoFocus
            />
            <SendButton
              disabled={disabled}
              loading={uploading}
              onClick={handleSendImage}
              ready
              label="Send photo"
            />
          </div>
        </div>
      </>
    );
  }

  const isReady = text.trim().length > 0 && !disabled;

  return (
    <>
      {editorPortal}
      <div className="border-border/60 bg-background/70 supports-backdrop-filter:bg-background/55 flex items-center gap-2 border-t p-3 backdrop-blur-xl backdrop-saturate-150 sm:p-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          aria-label="Attach photo"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => fileRef.current?.click()}
          disabled={disabled}
          title="Attach photo"
          aria-label="Attach photo"
          className="text-muted-foreground hover:text-copper size-11 shrink-0"
        >
          <ImagePlus className="size-5" aria-hidden />
        </Button>

        <Input
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className="flex-1"
        />

        <SendButton
          disabled={disabled || !text.trim()}
          loading={!!sending}
          onClick={handleSend}
          ready={isReady}
          label="Send message"
        />
      </div>
    </>
  );
}

interface SendButtonProps {
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
  ready: boolean;
  label: string;
}

/**
 * The send affordance toggles between the muted secondary button when
 * empty/disabled and the solid primary button when there's actually
 * something to send. The state change reads as deliberate intent.
 */
function SendButton({
  disabled,
  loading,
  onClick,
  ready,
  label,
}: SendButtonProps) {
  return (
    <Button
      type="button"
      variant={ready ? "default" : "secondary"}
      size="icon"
      onClick={onClick}
      disabled={disabled}
      loading={loading}
      title={label}
      aria-label={label}
      className={cn("size-11 shrink-0", !ready && "text-muted-foreground")}
    >
      {!loading && <Send className="size-4" aria-hidden />}
    </Button>
  );
}
