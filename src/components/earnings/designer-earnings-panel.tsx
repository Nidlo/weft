"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Hourglass,
  Receipt,
  Smartphone,
  Wallet,
} from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatPesewasShort, formatPesewas } from "@/lib/utils/order";
import { useDesignerEarningsDashboard } from "@/lib/hooks/use-earnings";
import { cn } from "@/lib/utils";
import {
  EARNINGS_BUCKETS,
  type EarningsBucket,
  type GqlDesignerEarningsDashboard,
  type GqlEarningsActivityItem,
  type GqlEarningsBucketSummary,
} from "@/types/graphql";

const STORAGE_KEY = "nidlo.earnings.buckets";

// Nidlo doesn't hold designer money - we're an intermediary that routes
// each client payment straight through to the designer. The bucket
// labels reflect that: "reached you" / "couldn't reach you yet" rather
// than wallet/payout framing that would imply we're sitting on funds.
const BUCKET_LABEL: Record<EarningsBucket, string> = {
  APP_PAID_OUT: "Reached you",
  APP_AWAITING_PAYOUT: "Couldn't reach you yet",
  OFFLINE_CONFIRMED: "Confirmed by you",
  OFFLINE_PENDING: "Pending your review",
  UNPAID: "Not paid yet",
};

const BUCKET_SUBTITLE: Record<EarningsBucket, string> = {
  APP_PAID_OUT: "Client paid through the app and it landed on your MoMo.",
  APP_AWAITING_PAYOUT:
    "Client paid through the app but the transfer to you is stuck. Add a MoMo number so it can land.",
  OFFLINE_CONFIRMED: "Cash / direct MoMo you marked as received.",
  OFFLINE_PENDING:
    "Cash / direct MoMo a client claims they paid - confirm or reject.",
  UNPAID: "Order in production with money still owed.",
};

const BUCKET_GROUP_LABEL: Record<"APP" | "OFFLINE" | "UNPAID", string> = {
  APP: "Through the app",
  OFFLINE: "Outside the app",
  UNPAID: "Still owed",
};

const BUCKET_GROUP: Record<EarningsBucket, "APP" | "OFFLINE" | "UNPAID"> = {
  APP_PAID_OUT: "APP",
  APP_AWAITING_PAYOUT: "APP",
  OFFLINE_CONFIRMED: "OFFLINE",
  OFFLINE_PENDING: "OFFLINE",
  UNPAID: "UNPAID",
};

type Selection = Record<EarningsBucket, boolean>;

const ALL_ON: Selection = {
  APP_PAID_OUT: true,
  APP_AWAITING_PAYOUT: true,
  OFFLINE_CONFIRMED: true,
  OFFLINE_PENDING: true,
  UNPAID: true,
};

// Module-level cache + listener pool so useSyncExternalStore can return
// a stable Selection reference across renders. Without the cache, each
// getSnapshot() would build a new object and trigger an infinite loop.
let cachedSelection: Selection | null = null;
const selectionListeners = new Set<() => void>();

// Always-on listener so the cache is invalidated as soon as any storage
// event fires (other tab, or test dispatches), without needing a
// component mounted. The component-level subscription also fires for
// its own re-render.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    cachedSelection = null;
  });
}

function loadSelection(): Selection {
  if (typeof window === "undefined") return ALL_ON;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return ALL_ON;
    const parsed = JSON.parse(raw) as Partial<Selection>;
    return { ...ALL_ON, ...parsed };
  } catch {
    return ALL_ON;
  }
}

function getSelectionSnapshot(): Selection {
  if (cachedSelection === null) cachedSelection = loadSelection();
  return cachedSelection;
}

function subscribeToSelection(callback: () => void): () => void {
  selectionListeners.add(callback);
  // Storage events fire from OTHER tabs - invalidate the cache so the
  // next snapshot re-reads from disk. Also makes tests deterministic:
  // clearing localStorage + dispatching a storage event resets state.
  const onStorage = (event: Event) => {
    if (
      event instanceof StorageEvent &&
      event.key !== null &&
      event.key !== STORAGE_KEY
    ) {
      return;
    }
    cachedSelection = null;
    callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    selectionListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function persistSelection(next: Selection): void {
  cachedSelection = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore - private mode, quota, etc. Selection just won't persist.
    }
  }
  selectionListeners.forEach((l) => l());
}

export function DesignerEarningsPanel() {
  const { dashboard, loading } = useDesignerEarningsDashboard();
  const selection = useSyncExternalStore(
    subscribeToSelection,
    getSelectionSnapshot,
    () => ALL_ON
  );

  const toggle = useCallback((bucket: EarningsBucket) => {
    const current = cachedSelection ?? loadSelection();
    persistSelection({ ...current, [bucket]: !current[bucket] });
  }, []);

  if (loading && dashboard === null) {
    return (
      <section data-testid="designer-earnings-panel">
        <PanelHeader />
        <Skeleton className="h-12 w-full rounded-2xl" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      </section>
    );
  }

  if (dashboard === null) {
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
      <Headline dashboard={dashboard} selection={selection} />
      <BucketRows
        dashboard={dashboard}
        selection={selection}
        onToggle={toggle}
      />
      {dashboard.recent.length > 0 && (
        <RecentList rows={dashboard.recent} selection={selection} />
      )}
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
        Full report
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
        No earnings data yet.
      </h3>
      <p className="text-muted-foreground mx-auto mt-1.5 max-w-xs text-sm">
        Once you take an order - online or offline - it will show up here in the
        right bucket.
      </p>
    </GlassCard>
  );
}

interface HeadlineProps {
  dashboard: GqlDesignerEarningsDashboard;
  selection: Selection;
}

function Headline({ dashboard, selection }: HeadlineProps) {
  const { thisMonthNet, allTimeNet, activeCount } = useMemo(() => {
    let thisMonth = 0;
    let allTime = 0;
    let active = 0;
    for (const b of dashboard.buckets) {
      if (selection[b.bucket]) {
        thisMonth += b.thisMonth.netPesewas;
        allTime += b.allTime.netPesewas;
        active += 1;
      }
    }
    return {
      thisMonthNet: thisMonth,
      allTimeNet: allTime,
      activeCount: active,
    };
  }, [dashboard, selection]);

  return (
    <GlassCard
      variant="solid"
      className="bg-thread-mesh mb-3 overflow-hidden p-5 sm:p-6"
    >
      <div className="text-copper flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
        <Wallet className="h-3.5 w-3.5" aria-hidden />
        Counting {activeCount} of 5 buckets
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em] uppercase">
            This month
          </p>
          <p className="text-display mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
            {formatPesewasShort(thisMonthNet)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em] uppercase">
            All-time
          </p>
          <p className="text-display mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
            {formatPesewasShort(allTimeNet)}
          </p>
        </div>
      </div>
      <p className="text-muted-foreground mt-3 text-xs">
        Tap any row below to include or exclude it from these totals.
      </p>
    </GlassCard>
  );
}

interface BucketRowsProps {
  dashboard: GqlDesignerEarningsDashboard;
  selection: Selection;
  onToggle: (bucket: EarningsBucket) => void;
}

function BucketRows({ dashboard, selection, onToggle }: BucketRowsProps) {
  // Group the buckets by their visual section so we can render a header
  // for each ("Through the app", "Offline", "Not paid yet"). EARNINGS_BUCKETS
  // is the canonical fixed order so groups land in the right sequence.
  const byGroup = useMemo(() => {
    const groups = new Map<
      "APP" | "OFFLINE" | "UNPAID",
      GqlEarningsBucketSummary[]
    >();
    for (const bucket of EARNINGS_BUCKETS) {
      const summary = dashboard.buckets.find((b) => b.bucket === bucket);
      if (!summary) continue;
      const g = BUCKET_GROUP[bucket];
      const existing = groups.get(g) ?? [];
      existing.push(summary);
      groups.set(g, existing);
    }
    return Array.from(groups.entries());
  }, [dashboard]);

  return (
    <div className="space-y-4">
      {byGroup.map(([group, summaries]) => (
        <div key={group}>
          <p className="text-muted-foreground mb-2 text-[10px] font-semibold tracking-[0.16em] uppercase">
            {BUCKET_GROUP_LABEL[group]}
          </p>
          <div className="space-y-1.5">
            {summaries.map((summary) => (
              <BucketRow
                key={summary.bucket}
                summary={summary}
                active={selection[summary.bucket]}
                onToggle={() => onToggle(summary.bucket)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

interface BucketRowProps {
  summary: GqlEarningsBucketSummary;
  active: boolean;
  onToggle: () => void;
}

function BucketRow({ summary, active, onToggle }: BucketRowProps) {
  const { bucket } = summary;
  const requiresAttention =
    bucket === "OFFLINE_PENDING" && summary.allTime.count > 0;
  const stuck =
    bucket === "APP_AWAITING_PAYOUT" && summary.allTime.netPesewas > 0;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active ? "true" : "false"}
      aria-label={`${BUCKET_LABEL[bucket]} - ${active ? "included" : "excluded"} from earnings totals`}
      className="block w-full focus:outline-none"
    >
      <GlassCard
        variant="solid"
        className={cn(
          "flex items-center justify-between gap-3 px-4 py-3 transition-all",
          "ring-1",
          active ? "ring-copper/30" : "ring-border opacity-60",
          "hover:ring-copper/50"
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl ring-1",
              active
                ? bucketIconClasses(bucket)
                : "bg-secondary text-muted-foreground ring-border"
            )}
          >
            <BucketIcon bucket={bucket} className="h-4 w-4" />
          </span>
          <div className="min-w-0 text-left">
            <p className="text-display truncate text-sm font-semibold tracking-tight">
              {BUCKET_LABEL[bucket]}
              {requiresAttention && (
                <span className="text-status-warning-fg ml-2 inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase">
                  <AlertTriangle className="h-3 w-3" aria-hidden />
                  Action
                </span>
              )}
            </p>
            <p className="text-muted-foreground line-clamp-2 text-xs">
              {BUCKET_SUBTITLE[bucket]}
            </p>
            <p className="text-muted-foreground mt-1 text-[11px] tabular-nums">
              {summary.allTime.count === 0
                ? "Nothing here yet"
                : `${summary.allTime.count} ${summary.allTime.count === 1 ? "item" : "items"} all-time`}
              {summary.thisMonth.netPesewas > 0 &&
                ` · ${formatPesewasShort(summary.thisMonth.netPesewas)} this month`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <p
              className={cn(
                "text-display text-sm font-semibold tracking-tight tabular-nums",
                stuck && active && "text-status-warning-fg"
              )}
            >
              {formatPesewasShort(summary.allTime.netPesewas)}
            </p>
            <p className="text-muted-foreground text-[10px] tracking-wider uppercase">
              {active ? "Counted" : "Excluded"}
            </p>
          </div>
          <Checkbox checked={active} />
        </div>
      </GlassCard>
    </button>
  );
}

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
        checked
          ? "border-copper bg-copper text-background"
          : "border-border bg-background"
      )}
    >
      {checked && <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  );
}

interface RecentListProps {
  rows: GqlEarningsActivityItem[];
  selection: Selection;
}

function RecentList({ rows, selection }: RecentListProps) {
  const visible = rows.filter((r) => selection[r.bucket]);
  if (visible.length === 0) return null;

  return (
    <div className="mt-6">
      <header className="mb-3 flex items-end justify-between gap-3">
        <h3 className="text-display text-sm font-semibold tracking-tight">
          Recent activity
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
        {visible.map((row) => (
          <RecentRow key={`${row.bucket}-${row.id}`} row={row} />
        ))}
      </div>
    </div>
  );
}

function RecentRow({ row }: { row: GqlEarningsActivityItem }) {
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
              bucketIconClasses(row.bucket)
            )}
          >
            <BucketIcon bucket={row.bucket} className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-display truncate text-sm font-semibold tracking-tight">
              {formatPesewas(row.netPesewas)}
            </p>
            <p className="text-muted-foreground text-xs">
              {BUCKET_LABEL[row.bucket]} ·{" "}
              {new Date(row.dateIso).toLocaleDateString("en-GH", {
                day: "numeric",
                month: "short",
              })}
            </p>
          </div>
        </div>
        {row.requiresAction ? (
          <Button size="sm" variant="luxe-outline" asChild>
            <span className="pointer-events-none">Review</span>
          </Button>
        ) : (
          <ArrowRight
            className="text-muted-foreground/60 group-hover:text-foreground h-4 w-4 shrink-0 transition-colors"
            aria-hidden
          />
        )}
      </GlassCard>
    </Link>
  );
}

function BucketIcon({
  bucket,
  className,
}: {
  bucket: EarningsBucket;
  className?: string;
}) {
  switch (bucket) {
    case "APP_PAID_OUT":
      return <CheckCircle2 className={className} aria-hidden />;
    case "APP_AWAITING_PAYOUT":
      return <Hourglass className={className} aria-hidden />;
    case "OFFLINE_CONFIRMED":
      return <Smartphone className={className} aria-hidden />;
    case "OFFLINE_PENDING":
      return <Clock className={className} aria-hidden />;
    case "UNPAID":
      return <Receipt className={className} aria-hidden />;
  }
}

function bucketIconClasses(bucket: EarningsBucket): string {
  switch (bucket) {
    case "APP_PAID_OUT":
      return "bg-status-success-soft text-status-success ring-status-success/20";
    case "APP_AWAITING_PAYOUT":
      return "bg-status-warning-soft text-status-warning-fg ring-status-warning/30";
    case "OFFLINE_CONFIRMED":
      return "bg-copper/10 text-copper ring-copper/20";
    case "OFFLINE_PENDING":
      return "bg-status-info-soft text-status-info-fg ring-status-info/20";
    case "UNPAID":
      return "bg-secondary text-muted-foreground ring-border";
  }
}
