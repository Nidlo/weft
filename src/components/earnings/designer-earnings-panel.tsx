"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Hourglass,
  Receipt,
  TrendingUp,
} from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPesewasShort, formatPesewas } from "@/lib/utils/order";
import { useDesignerEarningsDashboard } from "@/lib/hooks/use-earnings";
import { cn } from "@/lib/utils";
import type {
  GqlDesignerEarningsDashboard,
  GqlEarningsBreakdownItem,
  PayoutStatusValue,
} from "@/types/graphql";

// Dashboard earnings strip. Surfaces this-month / all-time / awaiting-
// payout-setup nets, a month-end pace projection, and the 5 most-recent
// payouts inline so designers don't have to leave /dashboard to see
// what's moved. The full filterable report still lives on /earnings.
export function DesignerEarningsPanel() {
  const { dashboard, loading } = useDesignerEarningsDashboard();

  if (loading && dashboard === null) {
    return (
      <section data-testid="designer-earnings-panel">
        <PanelHeader />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </section>
    );
  }

  if (dashboard === null || dashboard.allTime.ordersCount === 0) {
    return (
      <section data-testid="designer-earnings-panel">
        <PanelHeader />
        <EmptyState />
      </section>
    );
  }

  return (
    <section data-testid="designer-earnings-panel">
      <PanelHeader />
      <div className="grid gap-3 sm:grid-cols-3">
        <WindowTile
          icon={TrendingUp}
          eyebrow="This month"
          netPesewas={dashboard.thisMonth.netPesewas}
          ordersCount={dashboard.thisMonth.ordersCount}
        />
        <WindowTile
          icon={Receipt}
          eyebrow="All-time"
          netPesewas={dashboard.allTime.netPesewas}
          ordersCount={dashboard.allTime.ordersCount}
        />
        <AwaitingTile
          netPesewas={dashboard.thisMonth.awaitingPayoutSetupPesewas}
        />
      </div>

      <PaceProjection dashboard={dashboard} />

      {dashboard.recent.length > 0 && <RecentList rows={dashboard.recent} />}
    </section>
  );
}

function PanelHeader() {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div>
        <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
          Earnings
        </p>
        <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
          Your earnings
        </h2>
      </div>
      <Link
        href="/earnings"
        className="text-foreground/80 hover:text-foreground inline-flex items-center gap-1 text-sm font-medium transition-colors"
      >
        View report
        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
      </Link>
    </header>
  );
}

function EmptyState() {
  return (
    <GlassCard
      variant="solid"
      className="flex flex-col items-center py-10 text-center"
    >
      <span className="bg-secondary text-foreground flex size-12 items-center justify-center rounded-2xl">
        <Receipt className="h-5 w-5" aria-hidden />
      </span>
      <h3 className="text-display mt-4 text-lg font-semibold tracking-tight">
        No earnings yet.
      </h3>
      <p className="text-muted-foreground mx-auto mt-1.5 max-w-xs text-sm">
        Once a client pays for an order, your net (after the platform fee) will
        land here in real time.
      </p>
    </GlassCard>
  );
}

interface WindowTileProps {
  icon: typeof TrendingUp;
  eyebrow: string;
  netPesewas: number;
  ordersCount: number;
}

function WindowTile({
  icon: Icon,
  eyebrow,
  netPesewas,
  ordersCount,
}: WindowTileProps) {
  return (
    <GlassCard variant="solid" className="p-5">
      <div className="flex items-center gap-2">
        <Icon className="text-copper h-4 w-4" aria-hidden />
        <span className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em] uppercase">
          {eyebrow}
        </span>
      </div>
      <p className="text-display mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
        {formatPesewasShort(netPesewas)}
      </p>
      <p className="text-muted-foreground mt-1.5 text-xs">
        {ordersCount === 0
          ? "No settled orders"
          : `${ordersCount} ${ordersCount === 1 ? "order" : "orders"} net`}
      </p>
    </GlassCard>
  );
}

function AwaitingTile({ netPesewas }: { netPesewas: number }) {
  const hasStuck = netPesewas > 0;
  return (
    <GlassCard
      variant="solid"
      className={cn("p-5", hasStuck && "ring-status-warning/30 ring-1")}
    >
      <div className="flex items-center gap-2">
        <Hourglass
          className={cn(
            "h-4 w-4",
            hasStuck ? "text-status-warning-fg" : "text-muted-foreground"
          )}
          aria-hidden
        />
        <span
          className={cn(
            "text-[11px] font-semibold tracking-[0.16em] uppercase",
            hasStuck ? "text-status-warning-fg" : "text-muted-foreground"
          )}
        >
          Awaiting setup
        </span>
      </div>
      <p className="text-display mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
        {formatPesewasShort(netPesewas)}
      </p>
      {hasStuck ? (
        <Link
          href="/profile/payout-accounts"
          className="text-status-warning-fg mt-1.5 inline-flex items-center gap-1 text-xs font-semibold hover:underline"
        >
          Set up payout
          <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      ) : (
        <p className="text-muted-foreground mt-1.5 text-xs">
          Nothing stuck on payout
        </p>
      )}
    </GlassCard>
  );
}

// Linear extrapolation of this-month's net to the end of the month
// based on elapsed-day share. Intentionally simple: designers care
// about the headline ("you're on track for X") not the math. We hide
// it entirely on day 1 (no signal) or when no orders settled yet.
function PaceProjection({
  dashboard,
}: {
  dashboard: GqlDesignerEarningsDashboard;
}) {
  const thisMonthNet = dashboard.thisMonth.netPesewas;
  if (thisMonthNet === 0) return null;

  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  ).getDate();

  if (dayOfMonth < 2) return null;

  const projected = Math.round((thisMonthNet / dayOfMonth) * daysInMonth);

  return (
    <GlassCard
      variant="solid"
      className="bg-thread-mesh mt-3 flex items-start gap-3 p-4"
    >
      <span className="bg-copper/10 text-copper flex size-9 shrink-0 items-center justify-center rounded-xl">
        <TrendingUp className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-foreground/90 text-sm leading-relaxed">
        At this pace, you&apos;ll hit{" "}
        <span className="text-display font-semibold tabular-nums">
          {formatPesewasShort(projected)}
        </span>{" "}
        by month-end.{" "}
        <span className="text-muted-foreground">
          Currently {formatPesewasShort(thisMonthNet)} from{" "}
          {dashboard.thisMonth.ordersCount}{" "}
          {dashboard.thisMonth.ordersCount === 1 ? "order" : "orders"} in{" "}
          {dayOfMonth} {dayOfMonth === 1 ? "day" : "days"}.
        </span>
      </p>
    </GlassCard>
  );
}

function RecentList({ rows }: { rows: GqlEarningsBreakdownItem[] }) {
  return (
    <div className="mt-6">
      <header className="mb-3 flex items-end justify-between gap-3">
        <h3 className="text-display text-sm font-semibold tracking-tight">
          Recent transactions
        </h3>
        <Link
          href="/earnings"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors"
        >
          See all
          <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      </header>
      <div className="space-y-1.5">
        {rows.map((row) => (
          <RecentRow key={row.payoutId} row={row} />
        ))}
      </div>
    </div>
  );
}

function RecentRow({ row }: { row: GqlEarningsBreakdownItem }) {
  const reachedMomo = row.status === "success";
  const tone = recentTone(row.status);
  const label = recentLabel(row.status);
  const dateIso = reachedMomo
    ? (row.transferredAt ?? row.createdAt)
    : row.createdAt;

  return (
    <Link
      href={`/orders/${row.orderId}`}
      className="group block focus:outline-none"
    >
      <GlassCard
        variant="solid"
        className="ring-border group-hover:ring-copper/30 flex items-center justify-between gap-3 px-4 py-3 transition-shadow group-focus-visible:ring-2"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1",
              tone === "success" &&
                "bg-status-success-soft text-status-success ring-status-success/20",
              tone === "warn" &&
                "bg-status-warning-soft text-status-warning-fg ring-status-warning/30",
              tone === "muted" &&
                "bg-secondary text-muted-foreground ring-border"
            )}
          >
            {tone === "success" ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Clock className="h-3.5 w-3.5" aria-hidden />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-display truncate text-sm font-semibold tracking-tight">
              {formatPesewas(row.netPesewas)} net
            </p>
            <p className="text-muted-foreground text-xs">
              {label} ·{" "}
              {new Date(dateIso).toLocaleDateString("en-GH", {
                day: "numeric",
                month: "short",
              })}
            </p>
          </div>
        </div>
        <ArrowRight
          className="text-muted-foreground/60 group-hover:text-foreground h-4 w-4 shrink-0 transition-colors"
          aria-hidden
        />
      </GlassCard>
    </Link>
  );
}

function recentLabel(status: PayoutStatusValue): string {
  switch (status) {
    case "success":
      return "Paid to your MoMo";
    case "wallet_pending":
      return "Awaiting payout setup";
    case "failed":
      return "Transfer failed";
    case "processing":
      return "Transferring";
    case "pending":
    default:
      return "Pending";
  }
}

function recentTone(status: PayoutStatusValue): "success" | "warn" | "muted" {
  switch (status) {
    case "success":
      return "success";
    case "wallet_pending":
    case "failed":
      return "warn";
    case "processing":
    case "pending":
    default:
      return "muted";
  }
}
