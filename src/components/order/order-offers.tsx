"use client";

import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";

import { extractErrorMessage } from "@/lib/graphql/error-code";
import { useAnswerOffer } from "@/lib/hooks/use-orders";
import { formatPesewas, isNegotiableStatus } from "@/lib/utils/order";
import type {
  GqlOrderDetail,
  GqlOrderOffer,
  OrderOfferState,
} from "@/types/graphql";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { PriceProposalSheet } from "@/components/order/price-proposal-sheet";

const STATE: Record<
  OrderOfferState,
  {
    label: string;
    tone: "info" | "success" | "error" | "warning" | "neutral";
  }
> = {
  open: { label: "Waiting for an answer", tone: "info" },
  accepted: { label: "Accepted", tone: "success" },
  declined: { label: "Declined", tone: "error" },
  countered: { label: "Countered", tone: "warning" },
  closed: { label: "No longer open", tone: "neutral" },
};

interface OrderOffersProps {
  order: GqlOrderDetail;
  viewerId: string;
  onChanged: () => void;
}

/**
 * Every offer made on an order, newest first. The person an open offer was
 * made to can accept, decline or counter it here.
 */
export function OrderOffers({ order, viewerId, onChanged }: OrderOffersProps) {
  return (
    <GlassCard variant="solid" className="p-5 sm:p-6">
      <ol className="space-y-4">
        {[...order.offers].reverse().map((offer) => (
          <OfferRow
            key={offer.id}
            order={order}
            offer={offer}
            viewerId={viewerId}
            onChanged={onChanged}
          />
        ))}
      </ol>
    </GlassCard>
  );
}

function OfferRow({
  order,
  offer,
  viewerId,
  onChanged,
}: OrderOffersProps & { offer: GqlOrderOffer }) {
  const fromClient =
    offer.authorId !== null && offer.authorId === order.clientId;
  const madeTo = fromClient ? order.designerId : order.clientId;
  const canAnswer =
    offer.state === "open" &&
    madeTo === viewerId &&
    isNegotiableStatus(order.status);
  const isMine = viewerId === (fromClient ? order.clientId : order.designerId);
  const author = isMine
    ? "You"
    : fromClient
      ? order.client?.fullName || order.clientName || "Client"
      : order.designer.designerProfile?.displayName ||
        order.designer.fullName ||
        "Designer";
  const state = STATE[offer.state];

  return (
    <li className="border-border space-y-2 border-b pb-4 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-p1 font-semibold tabular-nums">
            {formatPesewas(offer.amount)}
            {offer.deadline &&
              ` by ${format(new Date(offer.deadline), "d MMM yyyy")}`}
          </p>
          <p className="text-muted-foreground text-p2">
            {author}, {format(new Date(offer.createdAt), "d MMM, HH:mm")}
          </p>
        </div>
        <Badge variant={state.tone}>{state.label}</Badge>
      </div>
      {offer.message && (
        <p className="text-p1 text-muted-foreground whitespace-pre-line">
          {offer.message}
        </p>
      )}
      {canAnswer && (
        <OfferAnswer order={order} offer={offer} onChanged={onChanged} />
      )}
    </li>
  );
}

function OfferAnswer({
  order,
  offer,
  onChanged,
}: {
  order: GqlOrderDetail;
  offer: GqlOrderOffer;
  onChanged: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const { acceptOffer, declineOffer, accepting, declining } = useAnswerOffer(
    order.id
  );

  async function answer(
    send: (offerId: string) => Promise<unknown>,
    done: string
  ) {
    setError(null);
    try {
      await send(offer.id);
      toast.success(done);
      onChanged();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          onClick={() => answer(acceptOffer, "Offer accepted")}
          disabled={declining}
          loading={accepting}
          loadingLabel="Accepting..."
        >
          Accept
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => answer(declineOffer, "Offer declined")}
          disabled={accepting}
          loading={declining}
          loadingLabel="Declining..."
        >
          Decline
        </Button>
        <PriceProposalSheet
          order={order}
          triggerLabel="Counter"
          defaultAmountGhs={(offer.amount / 100).toFixed(2)}
          onSuccess={onChanged}
        />
      </div>
      {error && (
        <p role="alert" className="text-status-error-fg text-p2">
          {error}
        </p>
      )}
    </div>
  );
}
