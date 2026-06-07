"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholder for an order detail page. Shared by the route-level
 * `loading.tsx` (shown during navigation) and the page's own pre-data branch
 * so both render identically and the transition is seamless.
 */
export function OrderDetailSkeleton() {
  return (
    <AppShell>
      <div className="space-y-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    </AppShell>
  );
}
