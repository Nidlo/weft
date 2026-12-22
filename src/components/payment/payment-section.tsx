"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditCard, CheckCircle2 } from "lucide-react";
import type {
  GqlPayment,
  GqlPaymentSummary,
  GqlPaymentSummaryInstallment,
  PaymentInstallmentStatus,
  PaymentStatusValue,
} from "@/types/graphql";
import { formatPesewas, type OrderStatusTone } from "@/lib/utils/order";
import {
  getPaymentStatusConfig,
  getPaymentMethodConfig,
  formatPaymentType,
} from "@/lib/utils/payment";

interface PaymentSectionProps {
  orderId: string;
  confirmedPrice: number;
  payments: GqlPayment[];
  summary: GqlPaymentSummary | null;
  isClient: boolean;
  orderStatus: string;
}

// One row of the per-installment progress list. Drives the new
// Slice-5 layout where each installment from the schedule gets its
// own line with amount + paid + status badge. Rendered when the BE
// returns a non-empty `installments` array; legacy orders fall back
// to the Deposit / Balance two-tile grid below.
function InstallmentRow({
  installment,
  payHref,
}: {
  installment: GqlPaymentSummaryInstallment;
  payHref: string | null;
}) {
  const { stageLabel, amountPesewas, paidPesewas, status } = installment;
  const config = installmentStatusConfig(status);
  const remaining = Math.max(0, amountPesewas - paidPesewas);

  return (
    <div
      className="flex items-start justify-between gap-3 py-2"
      data-testid={`installment-${installment.scheduleItemId}`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-p1 font-medium">{stageLabel}</p>
        <p className="text-muted-foreground text-p2 tabular-nums">
          {status === "paid"
            ? `Paid ${formatPesewas(paidPesewas)}`
            : status === "partial"
              ? `Paid ${formatPesewas(paidPesewas)} of ${formatPesewas(amountPesewas)} - ${formatPesewas(remaining)} to go`
              : `Owed ${formatPesewas(amountPesewas)}`}
        </p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <span className="text-p1 font-semibold tabular-nums">
            {formatPesewas(amountPesewas)}
          </span>
          <Badge variant={config.tone}>{config.label}</Badge>
        </div>
        {payHref !== null && (
          <Button
            size="sm"
            variant="outline"
            className="relative after:absolute after:-inset-1.5"
            asChild
            data-testid={`installment-pay-${installment.scheduleItemId}`}
          >
            <Link href={payHref}>Pay {formatPesewas(remaining)}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function installmentStatusConfig(status: PaymentInstallmentStatus): {
  label: string;
  tone: OrderStatusTone;
} {
  switch (status) {
    case "paid":
      return { label: "Paid", tone: "success" };
    case "partial":
      return { label: "Partial", tone: "warning" };
    case "unpaid":
    default:
      return { label: "Unpaid", tone: "neutral" };
  }
}

function PaymentRow({ payment }: { payment: GqlPayment }) {
  const statusConfig = getPaymentStatusConfig(payment.status);
  const methodConfig = getPaymentMethodConfig(payment.method);
  const isRefunded = !!payment.refundedAt;

  return (
    <div className="flex flex-col gap-1 py-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-p1 font-medium">
            {formatPaymentType(payment.type)}
          </p>
          <p className="text-muted-foreground text-p2">
            {methodConfig.shortLabel}
            {payment.paidAt && (
              <> &middot; {new Date(payment.paidAt).toLocaleDateString()}</>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-p1 font-semibold">
            {formatPesewas(payment.amount)}
          </span>
          <Badge variant={statusConfig.tone}>{statusConfig.label}</Badge>
        </div>
      </div>
      {isRefunded && (
        <div className="bg-status-info-soft text-status-info-fg text-p2 flex items-center gap-1 rounded-lg px-2.5 py-1.5">
          <span>
            Refunded {new Date(payment.refundedAt!).toLocaleDateString()}
          </span>
          {payment.refundReason && (
            <span className="truncate">&middot; {payment.refundReason}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function PaymentSection({
  orderId,
  confirmedPrice,
  payments,
  summary,
  isClient,
  orderStatus,
}: PaymentSectionProps) {
  // Every amount comes from the server's payment summary. Without it the
  // card says so and offers no Pay button, rather than guessing amounts.
  const depositAmount = summary?.depositAmount ?? null;
  const balanceAmount = summary?.balanceAmount ?? null;
  const depositStatus = summary?.depositStatus as PaymentStatusValue | null;
  const balanceStatus = summary?.balanceStatus as PaymentStatusValue | null;
  const depositOwed = summary?.depositOwed ?? 0;
  const balanceOwed = summary?.balanceOwed ?? 0;
  const isFullyPaid = summary?.isFullyPaid ?? false;
  const installments = summary?.installments ?? [];

  const canPayDeposit =
    isClient && depositOwed > 0 && depositStatus !== "pending";
  const canPayBalance =
    isClient &&
    depositOwed === 0 &&
    balanceOwed > 0 &&
    balanceStatus !== "pending";

  // Don't show payment section for cancelled/declined orders or orders without confirmed price
  const hiddenStatuses = ["cancelled", "declined", "pending"];
  if (hiddenStatuses.includes(orderStatus) || !confirmedPrice) return null;

  if (!summary) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-display text-h4 flex items-center gap-2">
            <CreditCard className="size-4" aria-hidden />
            Payments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p
            className="text-muted-foreground text-p1"
            data-testid="payment-summary-unavailable"
          >
            Payment details are unavailable right now. Refresh the page in a
            moment to see what&apos;s been paid and what&apos;s owed.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-display text-h4 flex items-center gap-2">
          <CreditCard className="size-4" aria-hidden />
          Payments
          {isFullyPaid && (
            <Badge variant="success" className="ml-auto">
              <CheckCircle2 aria-hidden />
              Fully Paid
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Per-installment progress (Slice 5) - one row per schedule
            installment with paid/partial/unpaid status. Falls back to
            the legacy Deposit/Balance grid for orders without a
            schedule (data-migration-free upgrade path). */}
        {installments.length > 0 ? (
          <div className="divide-y" data-testid="payment-installment-list">
            {installments.map((installment) => {
              // Per-installment Pay button is visible only for the
              // client (not the designer) and only on installments
              // that still owe something. The pay page reads
              // scheduleItemId from the query string and computes the
              // remaining-owed amount server-side.
              const showPayButton = isClient && installment.status !== "paid";
              const payHref = showPayButton
                ? `/orders/${orderId}/pay?type=balance&scheduleItemId=${installment.scheduleItemId}`
                : null;
              return (
                <InstallmentRow
                  key={installment.scheduleItemId}
                  installment={installment}
                  payHref={payHref}
                />
              );
            })}
          </div>
        ) : (
          <div
            className="grid grid-cols-2 gap-4"
            data-testid="payment-legacy-tiles"
          >
            <div>
              <p className="text-muted-foreground text-p2">Deposit</p>
              <p className="text-p1 font-semibold">
                {depositAmount !== null ? formatPesewas(depositAmount) : "-"}
              </p>
              {depositAmount !== null &&
                depositOwed > 0 &&
                depositOwed < depositAmount && (
                  <p className="text-status-warning-fg text-p2">
                    Remaining: {formatPesewas(depositOwed)}
                  </p>
                )}
              {depositStatus && (
                <Badge
                  variant={getPaymentStatusConfig(depositStatus).tone}
                  className="mt-1"
                >
                  {getPaymentStatusConfig(depositStatus).label}
                </Badge>
              )}
            </div>
            <div>
              <p className="text-muted-foreground text-p2">Balance</p>
              <p className="text-p1 font-semibold">
                {balanceAmount !== null ? formatPesewas(balanceAmount) : "-"}
              </p>
              {balanceAmount !== null &&
                balanceOwed > 0 &&
                balanceOwed < balanceAmount && (
                  <p className="text-status-warning-fg text-p2">
                    Remaining: {formatPesewas(balanceOwed)}
                  </p>
                )}
              {balanceStatus && (
                <Badge
                  variant={getPaymentStatusConfig(balanceStatus).tone}
                  className="mt-1"
                >
                  {getPaymentStatusConfig(balanceStatus).label}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Accounting summary */}
        {summary.totalPaid > 0 && (
          <div className="text-p1 space-y-1 border-t pt-3">
            {summary.totalPaidGateway > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Paid via app</span>
                <span className="font-medium">
                  {formatPesewas(summary.totalPaidGateway)}
                </span>
              </div>
            )}
            {summary.totalPaidExternal > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Paid offline (confirmed)
                </span>
                <span className="font-medium">
                  {formatPesewas(summary.totalPaidExternal)}
                </span>
              </div>
            )}
            <div className="flex justify-between font-semibold">
              <span>Total Paid</span>
              <span>{formatPesewas(summary.totalPaid)}</span>
            </div>
            {summary.amountRemaining > 0 && (
              <div className="text-status-warning-fg flex justify-between">
                <span>Amount Remaining</span>
                <span className="font-semibold">
                  {formatPesewas(summary.amountRemaining)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Payment history */}
        {payments.length > 0 && (
          <div className="border-t pt-3">
            <p className="text-muted-foreground text-p2 mb-2 font-semibold tracking-[0.16em] uppercase">
              Payment History
            </p>
            <div className="divide-y">
              {payments.map((p) => (
                <PaymentRow key={p.id} payment={p} />
              ))}
            </div>
          </div>
        )}

        {/* In-app pay buttons. Routes to /orders/[id]/pay where the
            existing PaymentMethodSelector / OTP / momo-pending flow
            takes over. The Pay-Balance button is gated until the
            deposit lands so the two phases don't race. */}
        {(canPayDeposit || canPayBalance) && (
          <div className="flex flex-wrap gap-2 pt-2">
            {canPayDeposit && (
              <Button size="lg" asChild className="flex-1">
                <Link
                  href={`/orders/${orderId}/pay?type=deposit`}
                  aria-label={`Pay deposit ${formatPesewas(depositOwed)}`}
                >
                  Pay Deposit ({formatPesewas(depositOwed)})
                </Link>
              </Button>
            )}
            {canPayBalance && (
              <Button size="lg" asChild className="flex-1">
                <Link
                  href={`/orders/${orderId}/pay?type=balance`}
                  aria-label={`Pay balance ${formatPesewas(balanceOwed)}`}
                >
                  Pay Balance ({formatPesewas(balanceOwed)})
                </Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
