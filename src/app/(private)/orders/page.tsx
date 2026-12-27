"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ClipboardList, Plus, Search } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useOrders } from "@/lib/hooks/use-orders";
import { useAtelierPermission } from "@/lib/hooks/use-atelier-permission";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { OrderCard } from "@/components/order/order-card";
import { MyWorkSection } from "@/components/order/my-work-section";
import { ACTIVE_STATUSES } from "@/lib/utils/order";

type TabValue = "all" | "active" | "completed" | "cancelled";

const STATUS_FILTERS: Record<TabValue, string | undefined> = {
  all: undefined,
  active: undefined, // filtered client-side
  completed: "delivered",
  cancelled: "cancelled",
};

const TAB_LABELS: Record<TabValue, string> = {
  all: "All",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function OrdersPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const atelierOrders = useAtelierPermission(user, "create_orders");
  const [tab, setTab] = useState<TabValue>("all");
  const [page, setPage] = useState(1);
  // Tab switches re-render the whole order list; mark that update non-urgent
  // so the tap stays responsive (PERF-10 / INP) instead of blocking the main
  // thread on the synchronous re-render.
  const [, startTransition] = useTransition();

  const { orders, paginatorInfo, loading, error } = useOrders(
    STATUS_FILTERS[tab],
    20,
    page
  );

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="space-y-6">
          <div>
            <Skeleton className="h-3 w-32" />
            {/* Real heading (not a skeleton bar) so the LCP element paints
                in the server HTML instead of waiting for the orders query.
                The text is identical in the loaded state, so no flash. */}
            <h1 className="text-display text-h1 mt-2">My orders</h1>
            <Skeleton className="mt-3 h-5 w-72" />
          </div>
          <Skeleton className="h-13 w-full max-w-md rounded-lg" />
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  const viewAs = user.isDesigner ? "designer" : "client";

  // Client-side filter for "active" tab
  const filteredOrders =
    tab === "active"
      ? orders.filter((o) => ACTIVE_STATUSES.includes(o.status))
      : orders;

  return (
    <AppShell>
      <div className="space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
              {user.isDesigner ? "Studio orders" : "Your orders"}
            </p>
            <h1 className="text-display text-h1 mt-2">My orders</h1>
            <p className="text-muted-foreground text-p1 mt-2">
              {user.isDesigner
                ? "Manage incoming orders and track production from sketch to delivery."
                : "Track your garment orders and follow every stitch from cutting to delivery."}
            </p>
          </div>
          {(atelierOrders.atelierId
            ? atelierOrders.allowed
            : user.isDesigner) && (
            <Button size="lg" asChild className="sm:shrink-0">
              <Link href="/orders/new">
                <Plus aria-hidden />
                New order
              </Link>
            </Button>
          )}
        </header>

        <MyWorkSection atelierId={atelierOrders.atelierId} />

        <Tabs
          value={tab}
          onValueChange={(v) => {
            startTransition(() => {
              setTab(v as TabValue);
              setPage(1);
            });
          }}
        >
          <TabsList className="h-auto w-full sm:w-fit sm:self-start">
            {(Object.keys(TAB_LABELS) as TabValue[]).map((key) => (
              <TabsTrigger
                key={key}
                value={key}
                className="min-h-11 px-2 sm:px-4"
              >
                {TAB_LABELS[key]}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent
            value={tab}
            className="focus-visible:ring-ring focus-visible:ring-offset-background mt-6 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            {loading && filteredOrders.length === 0 ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : error ? (
              <GlassCard
                variant="solid"
                className="rounded-xl py-12 text-center"
              >
                <p className="text-status-error-fg text-p1 font-medium">
                  Couldn&apos;t load your orders.
                </p>
                <p className="text-muted-foreground text-p1 mt-1">
                  Check your connection and try again.
                </p>
              </GlassCard>
            ) : filteredOrders.length === 0 ? (
              <GlassCard
                variant="solid"
                className="flex flex-col items-center rounded-xl px-4 py-16 text-center"
              >
                <span className="bg-secondary text-foreground flex size-16 items-center justify-center rounded-xl">
                  <ClipboardList className="size-7" aria-hidden />
                </span>
                <h2 className="text-display text-h3 mt-5">
                  {tab === "all" && "No orders yet."}
                  {tab === "active" && "Nothing in flight."}
                  {tab === "completed" && "No completed orders yet."}
                  {tab === "cancelled" && "No cancelled orders."}
                </h2>
                <p className="text-muted-foreground text-p1 mx-auto mt-2 max-w-sm text-pretty">
                  {user.isDesigner
                    ? tab === "all"
                      ? "Once clients commission you, their orders will land here."
                      : "Nothing matching this filter - try a different tab."
                    : tab === "all"
                      ? "Browse designers and place an order - you'll be able to follow every step from here."
                      : "Nothing matching this filter - try a different tab."}
                </p>
                {!user.isDesigner && (tab === "all" || tab === "active") && (
                  <Button size="lg" className="mt-6" asChild>
                    <Link href="/search">
                      <Search aria-hidden />
                      Browse designers
                    </Link>
                  </Button>
                )}
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order as Parameters<typeof OrderCard>[0]["order"]}
                    viewAs={viewAs}
                  />
                ))}

                {paginatorInfo?.hasMorePages && (
                  <div className="flex justify-center pt-4">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setPage((p) => p + 1)}
                      loading={loading}
                      loadingLabel="Loading..."
                    >
                      Load more
                    </Button>
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
