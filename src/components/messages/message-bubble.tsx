"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, CheckCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { getImageKitThumbnail } from "@/lib/utils/imagekit";
import { linkify } from "@/lib/utils/linkify";
import type { GqlMessage } from "@/types/graphql";
import { MessageLightbox } from "./message-lightbox";

interface MessageBubbleProps {
  message: GqlMessage;
  isOwn: boolean;
  showReadReceipt?: boolean;
  /** Whether this message is the last in a consecutive group from the same sender */
  isGroupTail?: boolean;
}

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageBubble({
  message,
  isOwn,
  showReadReceipt,
  isGroupTail = true,
}: MessageBubbleProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const hasMedia = !!message.mediaUrl;
  const hasBody = !!message.body;
  const isMediaOnly = hasMedia && !hasBody;

  return (
    <>
      <div
        className={cn(
          "flex max-w-[80%]",
          isOwn ? "ml-auto justify-end" : "mr-auto justify-start",
          !isGroupTail && "mb-0.5"
        )}
      >
        <div
          className={cn(
            "relative overflow-hidden",
            // Rounded corners with subtle tail on the last message of a group
            isGroupTail
              ? isOwn
                ? "rounded-xl rounded-br-[4px]"
                : "rounded-xl rounded-bl-[4px]"
              : "rounded-xl",
            // Padding varies for media-only vs text
            isMediaOnly ? "p-1" : "px-3.5 py-2",
            // Surfaces: own bubble = primary, theirs = soft secondary chip
            isOwn
              ? "bg-primary text-primary-foreground shadow-[var(--shadow-1)]"
              : "bg-secondary text-foreground ring-border/50 ring-1"
          )}
        >
          {hasMedia && (
            <button
              type="button"
              aria-label="View photo full size"
              className={cn(
                "focus-visible:ring-ring block overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                isOwn
                  ? "focus-visible:ring-offset-primary"
                  : "focus-visible:ring-offset-secondary",
                hasBody && "mb-1.5"
              )}
              onClick={() => setLightboxOpen(true)}
            >
              <Image
                src={getImageKitThumbnail(message.mediaUrl!, 400)}
                alt="Photo message"
                width={220}
                height={220}
                sizes="220px"
                className="h-auto max-w-[220px] rounded-lg"
              />
            </button>
          )}

          {hasBody && (
            <p className="text-p1 leading-relaxed whitespace-pre-wrap">
              {linkify(
                message.body!,
                cn(
                  "break-all underline underline-offset-2",
                  isOwn
                    ? "text-primary-foreground/80 hover:text-primary-foreground"
                    : "text-foreground/80 hover:text-foreground decoration-copper"
                )
              )}
            </p>
          )}

          {/* Timestamp + read receipt */}
          <div
            className={cn(
              "flex items-center gap-1",
              isOwn ? "justify-end" : "justify-start",
              hasBody ? "mt-1 -mb-0.5" : "mt-1.5 px-1"
            )}
          >
            <span
              className={cn(
                "text-p4 leading-none font-medium tabular-nums",
                isOwn ? "text-primary-foreground/60" : "text-muted-foreground"
              )}
            >
              {formatTime(message.createdAt)}
            </span>
            {isOwn && showReadReceipt && (
              <span
                role="img"
                className={cn(
                  message.readAt ? "text-copper" : "text-primary-foreground/60"
                )}
                aria-label={message.readAt ? "Read" : "Sent"}
              >
                {message.readAt ? (
                  <CheckCheck className="size-3.5" aria-hidden />
                ) : (
                  <Check className="size-3.5" aria-hidden />
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      {hasMedia && (
        <MessageLightbox
          src={message.mediaUrl!}
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
        />
      )}
    </>
  );
}
