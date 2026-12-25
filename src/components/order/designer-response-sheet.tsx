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
import { useRespondToOrder } from "@/lib/hooks/use-orders";
import { formatPesewas } from "@/lib/utils/order";
import type { GqlOrderDetail } from "@/types/graphql";

interface DesignerResponseSheetProps {
  order: GqlOrderDetail;
  onSuccess?: () => void;
}

/**
 * Designer's response to a pending order. Used to auto-grab budget_max
 * silently on "Accept" - the budget is now a starting point, not a
 * ceiling, so the designer commits to an explicit price every time.
 * The field pre-fills with budget_max so the one-tap happy path still
 * works for designers who genuinely want that, but they can edit before
 * confirming.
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
  const [counterPriceGhs, setCounterPriceGhs] = useState("");
  const [counterMessage, setCounterMessage] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const { respondToOrder, loading } = useRespondToOrder();

  const handleSubmit = async () => {
    if (!action) return;

    await respondToOrder({
      orderId: order.id,
      action,
      acceptedPrice:
        action === "accept"
          ? Math.round(parseFloat(acceptPriceGhs) * 100)
          : undefined,
      counterPrice:
        action === "counter"
          ? Math.round(parseFloat(counterPriceGhs) * 100)
          : undefined,
      counterMessage:
        action === "counter" ? counterMessage || undefined : undefined,
      declineReason:
        action === "decline" ? declineReason || undefined : undefined,
    });

    setOpen(false);
    setAction(null);
    onSuccess?.();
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
              onClick={() => setAction("accept")}
              className="w-full"
            >
              Accept at a price
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => setAction("counter")}
              className="w-full"
            >
              Counter Offer
            </Button>
            <Button
              variant="destructive"
              size="lg"
              onClick={() => setAction("decline")}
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
              hint="Starts at the budget ceiling. Adjust before confirming if you agreed on a different amount."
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
              <Button
                variant="outline"
                size="lg"
                onClick={() => setAction(null)}
              >
                Back
              </Button>
            </div>
          </div>
        ) : action === "counter" ? (
          <div className="mt-6 space-y-4">
            <Field htmlFor="counter-price" label="Your Price (GHS)" required>
              <Input
                className="h-11"
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 650.00"
                value={counterPriceGhs}
                onChange={(e) => setCounterPriceGhs(e.target.value)}
              />
            </Field>
            <Field htmlFor="counter-message" label="Message">
              <Textarea
                placeholder="Explain your pricing..."
                value={counterMessage}
                onChange={(e) => setCounterMessage(e.target.value)}
              />
            </Field>
            <div className="flex gap-2">
              <Button
                onClick={handleSubmit}
                disabled={!counterPriceGhs}
                loading={loading}
                loadingLabel="Sending..."
                size="lg"
                className="flex-1"
              >
                Send Counter Offer
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => setAction(null)}
              >
                Back
              </Button>
            </div>
          </div>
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
              <Button
                variant="outline"
                size="lg"
                onClick={() => setAction(null)}
              >
                Back
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
