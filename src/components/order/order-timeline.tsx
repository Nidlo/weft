"use client";

import { useState } from "react";
import Image from "next/image";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { cn } from "@/lib/utils";
import { getStatusConfig } from "@/lib/utils/order";
import type { GqlOrderUpdate } from "@/types/graphql";

interface OrderTimelineProps {
  updates: GqlOrderUpdate[];
  /** The order's own stages, to name the ones a production start skipped. */
  steps?: { id: string; name: string }[];
}

/** Badges for the team's check-in reviews. */
const KIND_LABEL = {
  approval: "Approved",
  change_request: "Changes requested",
} as const;

export function OrderTimeline({ updates, steps = [] }: OrderTimelineProps) {
  const [lightbox, setLightbox] = useState<{
    photos: string[];
    index: number;
  } | null>(null);

  if (updates.length === 0) {
    return (
      <p className="text-muted-foreground text-p1 py-4 text-center">
        No updates yet.
      </p>
    );
  }

  const sorted = [...updates].reverse();

  return (
    <>
      <ol>
        {sorted.map((update, index) => {
          const toConfig = getStatusConfig(update.toStatus);
          const isLatest = index === 0;
          const isLast = index === sorted.length - 1;
          const photos = update.photos ?? [];
          const skipped = (update.skipped ?? []).map(
            (key) =>
              steps.find((step) => step.id === key)?.name ??
              getStatusConfig(key).label
          );
          const stageName = update.step?.name ?? toConfig.label;
          const label = update.kind
            ? update.kind === "check_in"
              ? `Check-in: ${stageName}`
              : KIND_LABEL[update.kind]
            : skipped.length > 0
              ? `Started at ${stageName}`
              : stageName;

          const actorName = update.updatedBy
            ? update.updatedBy.fullName
            : "Nidlo";

          return (
            <li key={update.id} className="flex gap-3">
              <div className="flex flex-col items-center pt-1.5">
                <span
                  data-latest={isLatest || undefined}
                  className={cn(
                    "ring-background size-3 shrink-0 rounded-full ring-2",
                    isLatest ? "bg-copper" : "bg-foreground"
                  )}
                  aria-hidden
                />
                {!isLast && <span className="bg-border w-px flex-1" />}
              </div>

              <div className={cn("min-w-0 flex-1", !isLast && "pb-6")}>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={update.kind ? "neutral" : toConfig.tone}>
                    {label}
                  </Badge>
                  <span className="text-muted-foreground text-p2">
                    {new Date(update.createdAt).toLocaleDateString("en-GH", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                {skipped.length > 0 && (
                  <p className="text-muted-foreground text-p2 mt-1.5">
                    Skipped: {skipped.join(", ")}
                  </p>
                )}

                {update.notes && (
                  <p className="text-muted-foreground text-p1 mt-1.5">
                    {update.notes}
                  </p>
                )}

                {photos.length > 0 && (
                  <div className="mt-2 flex gap-2 overflow-x-auto">
                    {photos.map((url, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setLightbox({ photos, index: i })}
                        aria-label={`Open progress photo ${i + 1} of ${photos.length}`}
                        className="ring-offset-background focus-visible:ring-ring relative size-14 shrink-0 overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        <Image
                          src={url}
                          alt={`Progress photo ${i + 1}`}
                          fill
                          sizes="56px"
                          loading="lazy"
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-1.5 flex items-center gap-1.5">
                  <Avatar className="size-5">
                    <AvatarFallback className="text-p4">
                      {actorName?.charAt(0) ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-muted-foreground text-p2">
                    {actorName}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <ImageLightbox
        images={lightbox?.photos.map((url) => ({ url })) ?? []}
        index={lightbox?.index ?? null}
        onIndexChange={(i) =>
          setLightbox((prev) => (prev ? { ...prev, index: i } : prev))
        }
        onClose={() => setLightbox(null)}
      />
    </>
  );
}
