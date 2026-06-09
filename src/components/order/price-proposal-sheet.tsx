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
import { Label } from "@/components/ui/label";
import { useProposeOrderPrice } from "@/lib/hooks/use-orders";
import { formatPesewas } from "@/lib/utils/order";
import type { GqlOrderDetail } from "@/types/graphql";

interface PriceProposalSheetProps {
  order: GqlOrderDetail;
  /**
   * Label on the trigger button. Defaults to "Propose new price" - swap
   * to "Counter-propose" or similar at the call site to match the
   * surrounding action context.
   */
  triggerLabel?: string;
  /**
   * Pre-fill the amount field (in GHS, decimal). Useful when the caller
   * wants to seed the input with the current confirmed_price or the
   * outstanding proposal so the user can tweak from a known anchor.
   */
  defaultAmountGhs?: string;
  onSuccess?: () => void;
}

/**
 * Generic price-proposal entry for an order. Works at any non-terminal
 * status (Pending through Finishing) and for either party (client or
 * designer). Updates `counter_price` + the attribution columns on the
 * order; the OTHER party then accepts via the separate accept button
 * in the action bar.
 */
export function PriceProposalSheet({
  order,
  triggerLabel = "Propose new price",
  defaultAmountGhs = "",
  onSuccess,
}: PriceProposalSheetProps) {
  const [open, setOpen] = useState(false);
  const [amountGhs, setAmountGhs] = useState(defaultAmountGhs);
  const [message, setMessage] = useState("");
  const { proposeOrderPrice, loading } = useProposeOrderPrice(order.id);

  const handleSubmit = async () => {
    const pesewas = Math.round(parseFloat(amountGhs) * 100);
    if (!Number.isFinite(pesewas) || pesewas <= 0) return;

    await proposeOrderPrice({
      orderId: order.id,
      amount: pesewas,
      message: message.trim() || undefined,
    });

    setOpen(false);
    setAmountGhs("");
    setMessage("");
    onSuccess?.();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="luxe-outline" size="lg" className="gap-1.5">
          {triggerLabel}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {order.confirmedPrice != null
              ? "Update the agreed price"
              : "Propose a price"}
          </SheetTitle>
          <SheetDescription>
            Budget: {formatPesewas(order.budgetMin)} -{" "}
            {formatPesewas(order.budgetMax)}
            {order.confirmedPrice != null && (
              <> · Current agreed: {formatPesewas(order.confirmedPrice)}</>
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <div>
            <Label htmlFor="propose-amount">New price (GHS)</Label>
            <Input
              id="propose-amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g. 500.00"
              value={amountGhs}
              onChange={(e) => setAmountGhs(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="propose-message">Message (optional)</Label>
            <Textarea
              id="propose-message"
              placeholder="Why are you proposing this price?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleSubmit}
              disabled={!amountGhs || parseFloat(amountGhs) <= 0}
              loading={loading}
              loadingLabel="Sending..."
              className="flex-1"
            >
              Send proposal
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
