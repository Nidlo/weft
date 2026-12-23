"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { formatPesewas } from "@/lib/utils/order";
import { formatPaymentType } from "@/lib/utils/payment";
import type { PaymentTypeValue } from "@/types/graphql";

interface PaymentResultProps {
  status: "success" | "failed" | "timeout";
  amount: number;
  paymentType: PaymentTypeValue;
  onRetry?: () => void;
  onBackToOrder: () => void;
}

export function PaymentResult({
  status,
  amount,
  paymentType,
  onRetry,
  onBackToOrder,
}: PaymentResultProps) {
  return (
    <div className="flex flex-col items-center space-y-6 py-8 text-center">
      {status === "success" && (
        <>
          <div className="bg-status-success-soft flex size-20 items-center justify-center rounded-full">
            <CheckCircle2 className="text-status-success size-10" aria-hidden />
          </div>
          <div className="space-y-2">
            <h2 className="text-display text-h3 font-semibold tracking-tight">
              Payment Successful
            </h2>
            <p className="text-muted-foreground text-p1">
              Your {formatPaymentType(paymentType).toLowerCase()} of{" "}
              <strong>{formatPesewas(amount)}</strong> has been received.
            </p>
          </div>
        </>
      )}

      {status === "failed" && (
        <>
          <div className="bg-status-error-soft flex size-20 items-center justify-center rounded-full">
            <XCircle className="text-status-error size-10" aria-hidden />
          </div>
          <div className="space-y-2">
            <h2 className="text-display text-h3 font-semibold tracking-tight">
              Payment Failed
            </h2>
            <p className="text-muted-foreground text-p1">
              Your {formatPaymentType(paymentType).toLowerCase()} of{" "}
              <strong>{formatPesewas(amount)}</strong> could not be processed.
              Please try again.
            </p>
          </div>
        </>
      )}

      {status === "timeout" && (
        <>
          <div className="bg-status-warning-soft flex size-20 items-center justify-center rounded-full">
            <Clock className="text-status-warning size-10" aria-hidden />
          </div>
          <div className="space-y-2">
            <h2 className="text-display text-h3 font-semibold tracking-tight">
              Payment Pending
            </h2>
            <p className="text-muted-foreground text-p1">
              We haven&apos;t received confirmation yet. If you approved the
              payment, it may take a moment to process.
            </p>
          </div>
        </>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        {(status === "failed" || status === "timeout") && onRetry && (
          <Button size="lg" onClick={onRetry}>
            Try Again
          </Button>
        )}
        <Button
          size="lg"
          variant={status === "success" ? "default" : "outline"}
          onClick={onBackToOrder}
        >
          Back to Order
        </Button>
      </div>
    </div>
  );
}
