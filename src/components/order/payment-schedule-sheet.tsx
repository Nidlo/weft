"use client";

import { useState } from "react";
import { Calendar, Pencil } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { PaymentScheduleEditor } from "@/components/order/payment-schedule-editor";
import type { GqlOrderDetail } from "@/types/graphql";

interface PaymentScheduleSheetProps {
  order: GqlOrderDetail;
}

// Designer-only entry point to the schedule editor. Renders as a sheet so
// the form has room without us redesigning the order detail page. The
// editor itself drives the actual save + validation.
export function PaymentScheduleSheet({ order }: PaymentScheduleSheetProps) {
  const [open, setOpen] = useState(false);
  const hasSchedule = (order.paymentSchedule ?? []).length > 0;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          className="relative after:absolute after:-inset-1.5"
          variant="outline"
          size="sm"
        >
          {hasSchedule ? (
            <>
              <Pencil className="size-3.5" aria-hidden /> Edit payment terms
            </>
          ) : (
            <>
              <Calendar className="size-3.5" aria-hidden /> Set payment terms
            </>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full max-w-xl overflow-y-auto sm:max-w-2xl"
      >
        <SheetHeader>
          <SheetTitle className="text-display tracking-tight">
            Payment terms
          </SheetTitle>
          <SheetDescription>
            Split the order price across production stages. Each row is a
            percentage or a fixed amount; the total must equal the order price.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 px-4 pb-4">
          <PaymentScheduleEditor order={order} onSaved={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
