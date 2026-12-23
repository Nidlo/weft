"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

/** Back link shared by the order detail page and its skeleton. */
export function BackToOrdersLink() {
  return (
    <Link
      href="/orders"
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p1 relative inline-flex items-center gap-1.5 rounded-md transition-colors outline-none after:absolute after:-inset-x-1 after:-inset-y-3 focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Back to orders
    </Link>
  );
}

/**
 * Loading placeholder for an order detail page. Shared by the route-level
 * `loading.tsx` (shown during navigation) and the page's own pre-data branch
 * so both render identically and the transition is seamless.
 */
export function OrderDetailSkeleton() {
  return (
    <AppShell>
      <div className="space-y-8" aria-busy="true">
        <BackToOrdersLink />
        <header>
          <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
            Order
          </p>
          <Skeleton className="mt-2 h-10 w-64 max-w-full" />
          <Skeleton className="mt-3 h-4 w-48" />
        </header>
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    </AppShell>
  );
}
