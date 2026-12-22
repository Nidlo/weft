"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Banknote, RefreshCw } from "lucide-react";
import type { GqlPayout, PayoutStatusValue } from "@/types/graphql";
import { formatPesewas, type OrderStatusTone } from "@/lib/utils/order";
import { useRequestPayout } from "@/lib/hooks/use-payouts";

const PAYOUT_STATUS_CONFIG: Record<
  PayoutStatusValue,
  { label: string; tone: OrderStatusTone }
> = {
  pending: { label: "Pending", tone: "warning" },
  processing: { label: "Processing", tone: "info" },
  success: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "error" },
  wallet_pending: { label: "Awaiting Wallet", tone: "warning" },
  refunded: { label: "Refunded to client", tone: "neutral" },
};

function getPayoutStatusConfig(status: string) {
  return (
    PAYOUT_STATUS_CONFIG[status as PayoutStatusValue] ?? {
      label: status,
      tone: "neutral" as OrderStatusTone,
    }
  );
}

interface PayoutSectionProps {
  orderId: string;
  payouts: GqlPayout[];
  isDesigner: boolean;
}

export function PayoutSection({
  orderId,
  payouts,
  isDesigner,
}: PayoutSectionProps) {
  const { requestPayout, loading: retrying } = useRequestPayout(orderId);
  const [retryError, setRetryError] = useState<string | null>(null);

  if (payouts.length === 0) return null;

  const handleRetry = async (payoutId: string) => {
    setRetryError(null);
    try {
      await requestPayout(payoutId);
    } catch (err) {
      setRetryError(
        err instanceof Error ? err.message : "Retry failed. Please try again."
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-display text-h4 flex items-center gap-2">
          <Banknote className="size-4" aria-hidden />
          Designer Payouts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {retryError && (
          <div
            role="alert"
            className="border-status-error-soft bg-status-error-soft/40 text-status-error-fg text-p2 rounded-xl border p-3"
          >
            {retryError}
          </div>
        )}
        <div className="divide-y">
          {payouts.map((payout) => {
            const statusConfig = getPayoutStatusConfig(payout.status);
            return (
              <div
                key={payout.id}
                className="flex items-center justify-between py-2"
              >
                <div>
                  <p className="text-p1 font-medium">
                    {formatPesewas(payout.netAmount)}
                  </p>
                  <p className="text-muted-foreground text-p2">
                    {payout.platformFee > 0 && (
                      <>
                        Fee: {formatPesewas(payout.platformFee)} (
                        {
                          /* feeRate is basis points (1000 = 10.00%) */ payout.feeRate /
                            100
                        }
                        %)
                        {payout.transferredAt && " · "}
                      </>
                    )}
                    {payout.transferredAt &&
                      new Date(payout.transferredAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusConfig.tone}>
                    {statusConfig.label}
                  </Badge>
                  {isDesigner && payout.status === "failed" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="relative after:absolute after:-inset-1.5"
                      onClick={() => handleRetry(payout.id)}
                      loading={retrying}
                      loadingLabel="Retrying..."
                    >
                      <RefreshCw className="mr-1 size-3" aria-hidden />
                      Retry
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
