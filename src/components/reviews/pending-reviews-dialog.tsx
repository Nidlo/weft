"use client";

import { useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { Package, Star } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PENDING_REVIEWS } from "@/lib/graphql/queries/review";
import { useAuthStore } from "@/lib/stores/auth";

interface PendingReviewsData {
  pendingReviews: Array<{
    id: string;
    deliveredAt: string | null;
    designer: {
      id: string;
      fullName: string | null;
      designerProfile: {
        displayName: string | null;
        slug: string | null;
      } | null;
    } | null;
  }>;
}

const DISMISS_KEY = "nidlo:pending-reviews-dismissed-at";
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000;

// Routes where the popup must NOT open. The order-detail page already
// has its own ReviewPromptDialog auto-opener; payment / checkout flows
// must never be interrupted by an unrelated nudge.
const BLOCKED_PATH_PREFIXES = [
  "/orders/",
  "/payment",
  "/checkout",
  "/auth/",
  "/onboarding",
];

function isDismissedRecently(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const at = Number.parseInt(raw, 10);
    if (Number.isNaN(at)) return false;
    return Date.now() - at < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

function markDismissed(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // Storage quota / private mode: silently skip; the popup will just
    // show again on next mount, which is the same outcome as today.
  }
}

/**
 * Global popup that surfaces a client's delivered-but-unreviewed orders
 * on app open. Mounted once in AppShell; self-fetches via Apollo so any
 * authed route picks it up. Honors a 24h localStorage dismiss flag and
 * skips itself on the order detail, payment, and onboarding routes so
 * critical flows are never interrupted (the order page has its own
 * review prompter; everything else is in-progress work).
 */
export function PendingReviewsDialog() {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);

  const onBlockedPath = useMemo(
    () => BLOCKED_PATH_PREFIXES.some((p) => pathname?.startsWith(p) ?? false),
    [pathname]
  );

  const { data } = useQuery<PendingReviewsData>(PENDING_REVIEWS, {
    skip: !hasHydrated || !isAuthenticated || onBlockedPath,
    fetchPolicy: "cache-and-network",
  });

  const orders = data?.pendingReviews ?? [];
  const [dismissedThisSession, setDismissedThisSession] = useState(false);

  // SSR-safe initial read of the localStorage dismiss flag. Lazy
  // initializer guarantees this only runs on the first client render;
  // server render returns `true` (stay dismissed) so there's no
  // hydration mismatch when storage isn't available.
  const [respectStorageDismiss] = useState(() => isDismissedRecently());

  const open =
    hasHydrated &&
    isAuthenticated &&
    !onBlockedPath &&
    !dismissedThisSession &&
    !respectStorageDismiss &&
    orders.length > 0;

  const handleLater = () => {
    markDismissed();
    setDismissedThisSession(true);
  };

  const handleReview = (orderId: string) => {
    markDismissed();
    setDismissedThisSession(true);
    router.push(`/orders/${orderId}?review=1`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleLater();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-display text-h3 flex items-center gap-2">
            <Star className="fill-copper text-copper h-4 w-4" aria-hidden />
            Share your review
          </DialogTitle>
          <DialogDescription>
            You have {orders.length} {orders.length === 1 ? "order" : "orders"}{" "}
            waiting on your review. A quick rating helps the next client pick
            the right designer.
          </DialogDescription>
        </DialogHeader>

        <ul className="divide-border/60 border-border/60 divide-y rounded-xl border">
          {orders.map((order) => {
            const designerName =
              order.designer?.designerProfile?.displayName ||
              order.designer?.fullName ||
              "your designer";
            return (
              <li key={order.id} className="flex items-center gap-3 px-4 py-3">
                <Package
                  className="text-muted-foreground h-4 w-4 shrink-0"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="text-p1 truncate font-medium">{designerName}</p>
                  <p className="text-muted-foreground text-p2">
                    Delivered order
                  </p>
                </div>
                <Button
                  type="button"
                  variant="luxe-outline"
                  size="sm"
                  onClick={() => handleReview(order.id)}
                >
                  Review now
                </Button>
              </li>
            );
          })}
        </ul>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={handleLater}>
            Maybe later
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
