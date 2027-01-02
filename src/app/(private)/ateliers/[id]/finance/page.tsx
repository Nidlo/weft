"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import {
  ATELIER,
  ATELIER_FINANCE,
  ATELIER_FINANCE_ENTRIES,
} from "@/lib/graphql/queries/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { formatPesewas } from "@/lib/utils/order";
import { cn } from "@/lib/utils";
import type {
  AtelierFinanceList,
  GqlAtelier,
  GqlAtelierFinanceEntry,
  GqlAtelierFinanceEntryPage,
  GqlAtelierFinanceTotal,
} from "@/types/graphql";
import {
  DateRangePicker,
  lastDays,
  type DateRange,
} from "@/components/atelier/date-range-picker";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

const PER_PAGE = 20;

const LIST_LABELS: Record<AtelierFinanceList, string> = {
  PAYMENTS: "Paid through Nidlo",
  OFFLINE: "Offline payments",
  REFUNDS: "Refunded to clients",
  PAID_OUT: "Paid out",
  PAYOUTS_WAITING: "Payouts on the way",
  COSTS: "Costs",
};

const WAITING_LABELS: Record<string, string> = {
  pending: "Pending",
  processing: "Transferring",
  failed: "Transfer failed",
  wallet_pending: "Needs a payout account",
};

export default function AtelierFinancePage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("atelier_finance");
  const [range, setRange] = useState(() => lastDays(30));
  const [list, setList] = useState<AtelierFinanceList>("PAYMENTS");

  const atelierQuery = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id },
    skip: !isReady,
  });
  const atelier = atelierQuery.data?.atelier;
  const holds = (key: string) =>
    !!atelier &&
    (atelier.isOwner || (atelier.viewerPermissions ?? []).includes(key));
  const allowed = enabled && holds("manage_finance");
  const hasRange = !!range.from && !!range.to;
  const totalsQuery = useQuery<{ atelierFinance: GqlAtelierFinanceTotal[] }>(
    ATELIER_FINANCE,
    {
      variables: { atelierId: id, ...range },
      skip: !allowed || !hasRange,
    }
  );
  const totals = totalsQuery.data?.atelierFinance;
  const error = atelierQuery.error ?? totalsQuery.error;

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-6">
        <div>
          <Link
            href={`/ateliers/${id}`}
            className="text-muted-foreground hover:text-foreground text-p1 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to atelier
          </Link>
          <h1 className="text-display text-h1 mt-4 leading-tight font-semibold tracking-tight">
            Finance
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            Money in, money out and costs on the atelier&apos;s orders.
          </p>
        </div>

        {allowed && <DateRangePicker value={range} onChange={setRange} />}

        {error ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            {serverErrorMessage(error, "Couldn't load the finance numbers.")}
          </GlassCard>
        ) : atelier && !allowed ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            You don&apos;t have access to finance for this atelier.
          </GlassCard>
        ) : allowed && !hasRange ? (
          <GlassCard variant="solid" className="text-muted-foreground p-6">
            Pick both dates to see the numbers.
          </GlassCard>
        ) : !totals ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <>
            <Totals totals={totals} selected={list} onSelect={setList} />
            <Entries
              key={`${list}:${range.from}:${range.to}`}
              atelierId={id}
              range={range}
              list={list}
              linkOrders={holds("view_orders")}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

function Totals({
  totals,
  selected,
  onSelect,
}: {
  totals: GqlAtelierFinanceTotal[];
  selected: AtelierFinanceList;
  onSelect: (list: AtelierFinanceList) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3" role="group" aria-label="Totals">
      {totals.map((total) => {
        const active = total.list === selected;
        return (
          <button
            key={total.list}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(total.list)}
            className={cn(
              "bg-card focus-visible:ring-ring rounded-xl border p-4 text-left outline-none focus-visible:ring-2",
              active ? "border-primary" : "border-border"
            )}
          >
            <span className="text-muted-foreground text-p3 block">
              {LIST_LABELS[total.list]}
            </span>
            <span className="text-p1 mt-1 block font-semibold tabular-nums">
              {formatPesewas(total.totalPesewas)}
            </span>
            <span className="text-muted-foreground text-p3 block">
              {total.count} {total.count === 1 ? "entry" : "entries"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Entries({
  atelierId,
  range,
  list,
  linkOrders,
}: {
  atelierId: string;
  range: DateRange;
  list: AtelierFinanceList;
  linkOrders: boolean;
}) {
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const { data, error, fetchMore } = useQuery<{
    atelierFinanceEntries: GqlAtelierFinanceEntryPage;
  }>(ATELIER_FINANCE_ENTRIES, {
    variables: { atelierId, ...range, list, page: 1 },
  });
  const page = data?.atelierFinanceEntries;

  const loadMore = async () => {
    if (!page) return;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      await fetchMore({
        variables: { page: Math.floor(page.entries.length / PER_PAGE) + 1 },
        updateQuery: (previous, { fetchMoreResult }) => {
          const seen = new Set(
            previous.atelierFinanceEntries.entries.map((entry) => entry.id)
          );
          const next = fetchMoreResult.atelierFinanceEntries;
          return {
            atelierFinanceEntries: {
              ...next,
              entries: [
                ...previous.atelierFinanceEntries.entries,
                ...next.entries.filter((entry) => !seen.has(entry.id)),
              ],
            },
          };
        },
      });
    } catch {
      setMoreFailed(true);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section aria-labelledby="finance-entries">
      <h2 id="finance-entries" className="text-p1 mb-3 font-semibold">
        {LIST_LABELS[list]}
      </h2>
      {error && !page ? (
        <GlassCard variant="solid" className="p-6" role="alert">
          {serverErrorMessage(error, "Couldn't load the entries.")}
        </GlassCard>
      ) : !page ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : page.entries.length === 0 ? (
        <GlassCard variant="solid" className="text-muted-foreground p-6">
          Nothing in these dates.
        </GlassCard>
      ) : (
        <div className="space-y-4">
          <GlassCard variant="solid" className="p-2">
            <ul className="divide-border divide-y">
              {page.entries.map((entry) => (
                <li key={entry.id}>
                  {linkOrders ? (
                    <Link
                      href={`/orders/${entry.orderId}`}
                      className="hover:bg-secondary block rounded-lg px-4 py-3"
                    >
                      <EntryRow entry={entry} />
                    </Link>
                  ) : (
                    <div className="px-4 py-3">
                      <EntryRow entry={entry} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </GlassCard>
          {moreFailed && (
            <p role="alert" className="text-p2 text-center">
              Couldn&apos;t load more. Try again.
            </p>
          )}
          {page.hasMore && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => void loadMore()}
              loading={loadingMore}
              loadingLabel="Loading..."
            >
              Load more
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function EntryRow({ entry }: { entry: GqlAtelierFinanceEntry }) {
  const day = new Date(entry.date).toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const details = [
    day,
    entry.orderReference,
    entry.status && (WAITING_LABELS[entry.status] ?? entry.status),
  ].filter(Boolean);

  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-p1 truncate font-medium">{entry.label}</p>
        <p className="text-muted-foreground text-p3">{details.join(" · ")}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-p1 font-medium tabular-nums">
          {formatPesewas(entry.amountPesewas)}
        </p>
        {!!entry.feePesewas && (
          <p className="text-muted-foreground text-p3 tabular-nums">
            after {formatPesewas(entry.feePesewas)} fee
          </p>
        )}
      </div>
    </div>
  );
}
