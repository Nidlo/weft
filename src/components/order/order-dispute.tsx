"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";

import type { GqlOrderDispute } from "@/types/graphql";
import { formatPesewas } from "@/lib/utils/order";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-card";
import { ImageLightbox } from "@/components/ui/image-lightbox";

const OrderDisputeForm = dynamic(
  () => import("./order-dispute-form").then((m) => m.OrderDisputeForm),
  { ssr: false, loading: () => null }
);

const STATUS = {
  open: { label: "Open", variant: "warning" },
  investigating: { label: "Investigating", variant: "info" },
  resolved: { label: "Resolved", variant: "success" },
  closed: { label: "Closed", variant: "neutral" },
} as const;

const OUTCOME = {
  refund: "Full refund to the client",
  partial_refund: "Partial refund to the client",
  no_action: "No action needed",
  favor_designer: "Decided in the designer's favour",
  favor_client: "Decided in the client's favour",
} as const;

function progressText(dispute: GqlOrderDispute): string {
  if (dispute.status === "open") return "Waiting for Nidlo to review";
  if (dispute.status === "investigating") return "Nidlo is looking into it";
  if (!dispute.resolution) return "Nidlo has finished with this problem";
  const outcome = OUTCOME[dispute.resolution];
  return dispute.amount !== null
    ? `${outcome}: ${formatPesewas(dispute.amount)}`
    : outcome;
}

interface OrderDisputeProps {
  orderId: string;
  /** The latest problem reported on the order. */
  dispute: GqlOrderDispute | null;
  /** The viewer may report a new problem. */
  canReport: boolean;
  onChanged: () => void;
}

/** Report a problem on a delivered order, add photos, and follow what Nidlo decides. */
export function OrderDispute({
  orderId,
  dispute,
  canReport,
  onChanged,
}: OrderDisputeProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);

  return (
    <div className="space-y-4">
      {dispute && (
        <DisputeCard
          dispute={dispute}
          onAddPhotos={() => setEvidenceOpen(true)}
        />
      )}
      {canReport && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="lg"
            onClick={() => setReportOpen(true)}
          >
            Report a problem
          </Button>
          <p className="text-muted-foreground text-p2">
            Nidlo looks into it and decides.
          </p>
        </div>
      )}

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          {reportOpen && (
            <OrderDisputeForm
              orderId={orderId}
              onDone={onChanged}
              onClose={() => setReportOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={evidenceOpen} onOpenChange={setEvidenceOpen}>
        <DialogContent>
          {evidenceOpen && dispute && (
            <OrderDisputeForm
              disputeId={dispute.id}
              onDone={onChanged}
              onClose={() => setEvidenceOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DisputeCard({
  dispute,
  onAddPhotos,
}: {
  dispute: GqlOrderDispute;
  onAddPhotos: () => void;
}) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const status = STATUS[dispute.status];
  const openedOn = new Date(dispute.openedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const images = dispute.evidence.map((item) => ({
    url: item.url,
    caption: [item.uploadedByName, item.note].filter(Boolean).join(": "),
  }));
  const notes = [
    ...new Set(
      dispute.evidence.flatMap((item, i) =>
        item.note ? [images[i].caption] : []
      )
    ),
  ];

  return (
    <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={status.variant}>{status.label}</Badge>
          <p className="text-p1 font-semibold">{progressText(dispute)}</p>
        </div>
        <p className="text-muted-foreground text-p2 mt-2">
          Opened by {dispute.openedByName ?? "Nidlo support"} on {openedOn}
        </p>
      </div>

      {dispute.reason && (
        <p className="text-p1 break-words whitespace-pre-line">
          {dispute.reason}
        </p>
      )}

      {images.length > 0 && (
        <div className="flex gap-2 overflow-x-auto p-1">
          {images.map((image, i) => (
            <button
              type="button"
              key={dispute.evidence[i].id}
              onClick={() => setLightbox(i)}
              aria-label={`Open problem photo ${i + 1} of ${images.length}`}
              className="ring-offset-background focus-visible:ring-ring relative size-20 shrink-0 overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <Image
                src={image.url}
                alt={`Problem photo ${i + 1}`}
                fill
                sizes="80px"
                loading="lazy"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
      {notes.map((note) => (
        <p key={note} className="text-muted-foreground text-p2 break-words">
          {note}
        </p>
      ))}

      {dispute.canAddEvidence && (
        <Button variant="outline" onClick={onAddPhotos}>
          Add photos
        </Button>
      )}

      <ImageLightbox
        images={images}
        index={lightbox}
        onIndexChange={setLightbox}
        onClose={() => setLightbox(null)}
      />
    </GlassCard>
  );
}
