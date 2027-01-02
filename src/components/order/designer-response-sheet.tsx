"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { OfferForm } from "@/components/order/offer-form";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import { useRespondToOrder } from "@/lib/hooks/use-orders";
import { formatPesewas } from "@/lib/utils/order";
import type { GqlOrderDetail } from "@/types/graphql";

interface DesignerResponseSheetProps {
  order: GqlOrderDetail;
  onSuccess?: () => void;
}

/**
 * Designer's response to a pending order: accept at a price within the
 * client's budget, send a counter-offer for the client to answer, or decline.
 */
export function DesignerResponseSheet({
  order,
  onSuccess,
}: DesignerResponseSheetProps) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<"accept" | "counter" | "decline" | null>(
    null
  );
  const [acceptPriceGhs, setAcceptPriceGhs] = useState(
    ((order.budgetMax ?? 0) / 100).toFixed(2)
  );
  const [declineReason, setDeclineReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { respondToOrder, loading } = useRespondToOrder();

  const choose = (next: typeof action) => {
    setError(null);
    setAction(next);
  };

  const finish = () => {
    setOpen(false);
    choose(null);
    onSuccess?.();
  };

  const handleSubmit = async () => {
    if (action !== "accept" && action !== "decline") return;
    setError(null);

    try {
      await respondToOrder({
        orderId: order.id,
        action,
        acceptedPrice:
          action === "accept"
            ? Math.round(parseFloat(acceptPriceGhs) * 100)
            : undefined,
        declineReason:
          action === "decline" ? declineReason || undefined : undefined,
      });
      finish();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="lg">Respond to Order</Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Respond to Order</SheetTitle>
          <SheetDescription>
            Budget: {formatPesewas(order.budgetMin ?? 0)} -{" "}
            {formatPesewas(order.budgetMax ?? 0)}
          </SheetDescription>
        </SheetHeader>

        {!action ? (
          <div className="mt-6 grid gap-3">
            <Button
              size="lg"
              onClick={() => choose("accept")}
              className="w-full"
            >
              Accept at a price
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => choose("counter")}
              className="w-full"
            >
              Counter Offer
            </Button>
            <Button
              variant="destructive"
              size="lg"
              onClick={() => choose("decline")}
              className="w-full"
            >
              Decline
            </Button>
          </div>
        ) : action === "accept" ? (
          <div className="mt-6 space-y-4">
            <Field
              htmlFor="accept-price"
              label="Confirm price (GHS)"
              required
              hint="Up to the client's budget, or the price they offered. For anything higher, send a counter offer."
            >
              <Input
                className="h-11"
                type="number"
                step="0.01"
                min="0"
                value={acceptPriceGhs}
                onChange={(e) => setAcceptPriceGhs(e.target.value)}
              />
            </Field>
            <div className="flex gap-2">
              <Button
                onClick={handleSubmit}
                disabled={!acceptPriceGhs || parseFloat(acceptPriceGhs) <= 0}
                loading={loading}
                loadingLabel="Accepting..."
                size="lg"
                className="flex-1"
              >
                Confirm Accept
              </Button>
              <Button variant="outline" size="lg" onClick={() => choose(null)}>
                Back
              </Button>
            </div>
          </div>
        ) : action === "counter" ? (
          <OfferForm
            order={order}
            submitLabel="Send Counter Offer"
            cancelLabel="Back"
            onCancel={() => choose(null)}
            onSent={finish}
          />
        ) : (
          <div className="mt-6 space-y-4">
            <Field htmlFor="decline-reason" label="Reason">
              <Textarea
                placeholder="Why are you declining this order?"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
              />
            </Field>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                onClick={handleSubmit}
                loading={loading}
                loadingLabel="Declining..."
                size="lg"
                className="flex-1"
              >
                Confirm Decline
              </Button>
              <Button variant="outline" size="lg" onClick={() => choose(null)}>
                Back
              </Button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-status-error-fg text-p2 mt-4">
            {error}
          </p>
        )}
      </SheetContent>
    </Sheet>
  );
}
