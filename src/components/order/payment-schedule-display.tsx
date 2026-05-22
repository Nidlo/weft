"use client";

import { Calendar, Percent, Wallet } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { formatPesewasShort } from "@/lib/utils/order";
import type { GqlPaymentScheduleItem } from "@/types/graphql";

interface PaymentScheduleDisplayProps {
  items: GqlPaymentScheduleItem[];
  confirmedPrice: number;
}

// Read-only summary of an order's payment schedule. When `items` is empty
// the parent should render the legacy 50/50 fallback copy itself - this
// component renders nothing rather than guessing.
export function PaymentScheduleDisplay({
  items,
  confirmedPrice,
}: PaymentScheduleDisplayProps) {
  if (items.length === 0 || confirmedPrice === 0) return null;

  return (
    <GlassCard variant="solid" className="p-5" data-testid="payment-schedule">
      <div className="text-copper flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
        <Calendar className="h-3.5 w-3.5" aria-hidden />
        Payment schedule
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <ScheduleRow
            key={item.id}
            item={item}
            confirmedPrice={confirmedPrice}
          />
        ))}
      </ul>
      <div className="border-border mt-4 flex items-center justify-between border-t pt-3 text-sm">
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
}: {
  item: GqlPaymentScheduleItem;
  confirmedPrice: number;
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
    <li className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="bg-copper/10 text-copper flex size-7 shrink-0 items-center justify-center rounded-lg">
          {item.amountPesewas !== null ? (
            <Wallet className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <Percent className="h-3.5 w-3.5" aria-hidden />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-display truncate text-sm font-semibold tracking-tight">
            {item.stageLabel}
          </p>
          {formattedPercent !== null && (
            <p className="text-muted-foreground text-[11px] tabular-nums">
              {formattedPercent.replace(/\.00%$/, "%")} of order
            </p>
          )}
        </div>
      </div>
      <span className="text-display text-sm font-semibold tabular-nums">
        {formatPesewasShort(resolvedPesewas)}
      </span>
    </li>
  );
}
