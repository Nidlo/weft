"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholder for the dashboard. Shared by the route-level
 * `loading.tsx` (shown during navigation) and the page's own pre-hydration
 * branch, so both render identically and the transition is seamless.
 */
export function DashboardSkeleton() {
  return (
    <AppShell>
      <div className="space-y-12">
        <div>
          <Skeleton className="h-4 w-32" />
          <h1 className="text-display text-h1 mt-2">Your dashboard</h1>
          <Skeleton className="mt-2 h-5 w-full max-w-96" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-38 rounded-xl" />
          <Skeleton className="h-38 rounded-xl" />
          <Skeleton className="h-38 rounded-xl" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      </div>
    </AppShell>
  );
}
