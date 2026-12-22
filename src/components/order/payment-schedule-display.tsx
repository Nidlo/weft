"use client";

import { Calendar, Percent, Wallet } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { SharePaymentLinkButton } from "@/components/order/share-payment-link-button";
import { formatPesewasShort } from "@/lib/utils/order";
import type { GqlPaymentScheduleItem } from "@/types/graphql";

interface PaymentScheduleDisplayProps {
  items: GqlPaymentScheduleItem[];
  confirmedPrice: number;
  /**
   * Order id is only required when the viewer can issue per-installment
   * payment links (designer flows). Omit on read-only client views.
   */
  orderId?: string;
  /**
   * Enables the per-row "Share link" affordance. Caller is responsible
   * for the auth check (designer-only) - the component just renders the
   * button when this is true.
   */
  canShareLinks?: boolean;
}

// Read-only summary of an order's payment schedule. When `items` is empty
// the parent should render the legacy 50/50 fallback copy itself - this
// component renders nothing rather than guessing.
export function PaymentScheduleDisplay({
  items,
  confirmedPrice,
  orderId,
  canShareLinks = false,
}: PaymentScheduleDisplayProps) {
  if (items.length === 0 || confirmedPrice === 0) return null;

  const showShareButtons = canShareLinks && orderId !== undefined;

  return (
    <GlassCard variant="solid" className="p-5" data-testid="payment-schedule">
      <div className="text-copper text-p2 flex items-center gap-2 font-semibold tracking-[0.18em] uppercase">
        <Calendar className="size-3.5" aria-hidden />
        Payment schedule
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <ScheduleRow
            key={item.id}
            item={item}
            confirmedPrice={confirmedPrice}
            orderId={showShareButtons ? orderId : undefined}
          />
        ))}
      </ul>
      <div className="border-border text-p1 mt-4 flex items-center justify-between border-t pt-3">
        <span className="text-muted-foreground font-semibold tracking-wider uppercase">
          Total
        </span>
        <span className="text-display font-semibold tabular-nums">
          {formatPesewasShort(confirmedPrice)}
        </span>
      </div>
    </GlassCard>
  );
}

function ScheduleRow({
  item,
  confirmedPrice,
  orderId,
}: {
  item: GqlPaymentScheduleItem;
  confirmedPrice: number;
  orderId?: string;
}) {
  const resolvedPesewas =
    item.amountPesewas !== null
      ? item.amountPesewas
      : Math.round((confirmedPrice * (item.percentX100 ?? 0)) / 10_000);

  const formattedPercent =
    item.percentX100 !== null
      ? `${(item.percentX100 / 100).toFixed(2)}%`
      : null;

  return (
    <li className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="bg-copper/10 text-copper flex size-7 shrink-0 items-center justify-center rounded-lg">
          {item.amountPesewas !== null ? (
            <Wallet className="size-3.5" aria-hidden />
          ) : (
            <Percent className="size-3.5" aria-hidden />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-display text-p1 truncate font-semibold tracking-tight">
            {item.stageLabel}
          </p>
          {formattedPercent !== null && (
            <p className="text-muted-foreground text-p2 tabular-nums">
              {formattedPercent.replace(/\.00%$/, "%")} of order
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-display text-p1 font-semibold tabular-nums">
          {formatPesewasShort(resolvedPesewas)}
        </span>
        {orderId !== undefined && (
          <SharePaymentLinkButton
            orderId={orderId}
            scheduleItemId={item.id}
            label={item.stageLabel}
            size="sm"
          />
        )}
      </div>
    </li>
  );
}
