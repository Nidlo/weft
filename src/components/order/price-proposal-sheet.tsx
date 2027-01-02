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
import { OfferForm } from "@/components/order/offer-form";
import { formatPesewas } from "@/lib/utils/order";
import type { GqlOrderDetail } from "@/types/graphql";

interface PriceProposalSheetProps {
  order: GqlOrderDetail;
  /** Label on the trigger button, to match the actions around it. */
  triggerLabel?: string;
  /** Price the form starts at, in GHS, such as the one being countered. */
  defaultAmountGhs?: string;
  onSuccess?: () => void;
}

/**
 * Opens the offer form for either side of an order. The other side answers
 * from the order's offers.
 */
export function PriceProposalSheet({
  order,
  triggerLabel = "Propose new price",
  defaultAmountGhs = "",
  onSuccess,
}: PriceProposalSheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="lg" className="gap-1.5">
          {triggerLabel}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Make an offer</SheetTitle>
          <SheetDescription>
            Budget: {formatPesewas(order.budgetMin ?? 0)} -{" "}
            {formatPesewas(order.budgetMax ?? 0)}
            {order.confirmedPrice != null && (
              <> · Current agreed: {formatPesewas(order.confirmedPrice)}</>
            )}
          </SheetDescription>
        </SheetHeader>
        <OfferForm
          order={order}
          defaultAmountGhs={defaultAmountGhs}
          submitLabel="Send offer"
          cancelLabel="Cancel"
          onCancel={() => setOpen(false)}
          onSent={() => {
            setOpen(false);
            onSuccess?.();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
