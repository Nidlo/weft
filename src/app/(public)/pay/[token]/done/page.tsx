"use client";

import { Suspense, use, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Hourglass, XCircle } from "lucide-react";

import { usePaymentLinkByToken } from "@/lib/hooks/use-orders";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPesewasShort } from "@/lib/utils/order";

/**
 * Slice 6: post-checkout landing page.
 *
 * Moolre's hosted POS redirects the customer here after their session
 * ends (whether they paid, cancelled, or just closed the tab). We poll
 * the link's status briefly so a payment that just hit the webhook
 * shows as `used` even if the FE landed before the BE finished
 * processing - then settle on one of three states:
 *
 *   - used         -> "Payment received" success card
 *   - active       -> "Awaiting confirmation" hold card (webhook may
 *                     still be in flight; customer can retry the link)
 *   - revoked/null -> generic "session ended" copy
 */
export default function PayDonePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PublicChrome>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-4 h-32 w-full" />
        </PublicChrome>
      }
    >
      <PayDoneContent params={params} />
    </Suspense>
  );
}

function PayDoneContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { link, loading, refetch } = usePaymentLinkByToken(token);

  // Poll the link status for a short window so a webhook that fires a
  // beat AFTER Moolre redirects the customer still flips the page to
  // "Payment received" without a manual refresh. Caps at 6 polls
  // (~30s) to keep the throttle budget reasonable.
  useEffect(() => {
    if (link === null || link.status !== "active") return;
    let count = 0;
    const id = setInterval(() => {
      count += 1;
      refetch();
      if (count >= 6) clearInterval(id);
    }, 5000);
    return () => clearInterval(id);
  }, [link, refetch]);

  if (loading || link === null) {
    return (
      <PublicChrome>
        <GlassCard
          variant="solid"
          className="flex flex-col items-center py-10 text-center"
        >
          <span className="bg-secondary text-muted-foreground flex size-12 items-center justify-center rounded-2xl">
            <Hourglass className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
            Closing up...
          </h2>
          <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
            Wrapping up your payment session.
          </p>
        </GlassCard>
      </PublicChrome>
    );
  }

  if (link.status === "used") {
    return (
      <PublicChrome>
        <GlassCard
          variant="solid"
          className="flex flex-col items-center py-10 text-center"
          data-testid="done-success"
        >
          <span className="bg-status-success-soft text-status-success-fg flex size-12 items-center justify-center rounded-2xl">
            <CheckCircle2 className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
            Payment received.
          </h2>
          <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
            We&apos;ve credited {formatPesewasShort(link.amountPesewas)} to the
            designer. You can close this page now.
          </p>
        </GlassCard>
      </PublicChrome>
    );
  }

  if (link.status === "revoked") {
    return (
      <PublicChrome>
        <GlassCard
          variant="solid"
          className="flex flex-col items-center py-10 text-center"
        >
          <span className="bg-secondary text-muted-foreground flex size-12 items-center justify-center rounded-2xl">
            <XCircle className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
            The link was revoked.
          </h2>
          <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
            Reach out to the designer for a fresh link if you still need to pay.
          </p>
          <Button variant="ghost" asChild className="mt-5">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Go home
            </Link>
          </Button>
        </GlassCard>
      </PublicChrome>
    );
  }

  // status === "active": the customer either cancelled on Moolre's
  // page, or the webhook is still in flight. Give them a path back.
  return (
    <PublicChrome>
      <GlassCard
        variant="solid"
        className="flex flex-col items-center py-10 text-center"
        data-testid="done-awaiting"
      >
        <span className="bg-status-warning-soft text-status-warning-fg flex size-12 items-center justify-center rounded-2xl">
          <Hourglass className="h-5 w-5" aria-hidden />
        </span>
        <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
          Awaiting confirmation.
        </h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
          If you completed the payment we&apos;re still waiting on the
          confirmation from your provider. This page refreshes automatically. If
          you cancelled or want to try again, head back to the payment link.
        </p>
        <Button variant="luxe-outline" asChild className="mt-5">
          <Link href={`/pay/${link.token}`}>Back to payment</Link>
        </Button>
      </GlassCard>
    </PublicChrome>
  );
}

function PublicChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background min-h-screen">
      <header className="border-border border-b">
        <div className="mx-auto flex max-w-5xl items-center px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-display text-lg font-semibold tracking-tight">
              Nidlo
            </span>
            <span className="text-muted-foreground text-[10px] font-semibold tracking-[0.18em] uppercase">
              Secure pay
            </span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 py-10">{children}</main>
    </div>
  );
}
