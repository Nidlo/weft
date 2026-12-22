"use client";

import { Suspense, use, useEffect, useRef } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Hourglass,
  XCircle,
} from "lucide-react";

import { useAuthStore } from "@/lib/stores/auth";
import { usePaymentLinkByToken } from "@/lib/hooks/use-orders";
import { useVerifyPaymentLinkPayment } from "@/lib/hooks/use-payments";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPesewasShort } from "@/lib/utils/order";
import { LinkStatusCard } from "../link-status-card";

/**
 * Slice 6: post-checkout landing page.
 *
 * The hosted checkout redirects the customer here after their session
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
        <AppShell>
          <DoneShellInner>
            <Skeleton className="h-8 w-48 rounded-xl" />
            <Skeleton className="mt-4 h-32 w-full rounded-xl" />
          </DoneShellInner>
        </AppShell>
      }
    >
      <PayDoneContent params={params} />
    </Suspense>
  );
}

function PayDoneContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const { link, loading, refetch } = usePaymentLinkByToken(token);
  const { verifyPaymentLinkPayment } = useVerifyPaymentLinkPayment();
  const verifiedRef = useRef(false);

  // Pull the gateway's `reference` query param out of the URL once on
  // mount and ping the BE to verify the payment server-to-server. The
  // webhook may not have reached us (it never does in localhost dev),
  // so this is the only signal that closes the loop.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (verifiedRef.current) return;
    const reference = new URLSearchParams(window.location.search).get(
      "reference"
    );
    if (reference === null || reference === "") return;
    verifiedRef.current = true;
    verifyPaymentLinkPayment({ token, reference })
      .then(() => refetch())
      .catch(() => {
        // Silent: the poll below still catches a late webhook.
      });
  }, [token, verifyPaymentLinkPayment, refetch]);

  // Poll the link status for a short window so a webhook that fires a
  // beat AFTER the gateway redirects the customer still flips the
  // page to "Payment received" without a manual refresh. Caps at 6
  // polls (~30s) to keep the throttle budget reasonable.
  // Keyed on the status, not the link object: each refetch returns a new
  // object, which used to restart the interval and reset the budget.
  const linkStatus = link?.status ?? null;
  useEffect(() => {
    if (linkStatus !== "active") return;
    let count = 0;
    const id = setInterval(() => {
      count += 1;
      refetch();
      if (count >= 6) clearInterval(id);
    }, 5000);
    return () => clearInterval(id);
  }, [linkStatus, refetch]);

  if (!loading && link === null) {
    return (
      <AppShell>
        <DoneShellInner>
          <LinkStatusCard
            tone="warning"
            tag="Invalid"
            icon={AlertTriangle}
            testId="pay-link-invalid"
            title="This payment link isn't valid"
            body="Check the link you were sent, or ask the designer for a new one."
          />
        </DoneShellInner>
      </AppShell>
    );
  }

  if (loading || link === null) {
    return (
      <AppShell>
        <DoneShellInner>
          <LinkStatusCard
            tone="info"
            tag="Checking"
            icon={Hourglass}
            title="Closing up..."
            body="Wrapping up your payment session."
          />
        </DoneShellInner>
      </AppShell>
    );
  }

  if (link.status === "used") {
    const orderHref = `/orders/${link.orderId}`;
    // While auth state hydrates, hold the CTA so we don't briefly render
    // the "Sign in" copy for an authenticated viewer.
    const ctaHref =
      !hasHydrated || isAuthenticated
        ? orderHref
        : `/auth?next=${encodeURIComponent(orderHref)}`;
    const ctaLabel = !hasHydrated
      ? "Continue"
      : isAuthenticated
        ? "View your order"
        : "Sign in to track your order";

    return (
      <AppShell>
        <DoneShellInner>
          <LinkStatusCard
            tone="success"
            tag="Paid"
            icon={CheckCircle2}
            testId="done-success"
            title="Payment received."
            body={
              <>
                We&apos;ve credited {formatPesewasShort(link.amountPesewas)} to
                the designer.
                {!hasHydrated || isAuthenticated
                  ? " Head back to your order to see what's next."
                  : " Sign in with your phone to keep tabs on this order."}
              </>
            }
            actions={
              <Button asChild size="lg" data-testid="done-cta">
                <Link href={ctaHref}>
                  {ctaLabel}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            }
          />
        </DoneShellInner>
      </AppShell>
    );
  }

  if (link.status === "revoked") {
    return (
      <AppShell>
        <DoneShellInner>
          <LinkStatusCard
            tone="neutral"
            tag="Revoked"
            icon={XCircle}
            title="The link was revoked."
            body="Reach out to the designer for a fresh link if you still need to pay."
            actions={
              <Button variant="outline" size="lg" asChild>
                <Link href="/">
                  <ArrowLeft className="size-4" aria-hidden /> Go home
                </Link>
              </Button>
            }
          />
        </DoneShellInner>
      </AppShell>
    );
  }

  // status === "active": the customer either cancelled on the hosted
  // checkout, or the webhook is still in flight. Give them a path back.
  return (
    <AppShell>
      <DoneShellInner>
        <LinkStatusCard
          tone="warning"
          tag="Pending"
          icon={Hourglass}
          testId="done-awaiting"
          title="Awaiting confirmation."
          body="If you completed the payment we're still waiting on the confirmation from your provider. This page refreshes automatically. If you cancelled or want to try again, head back to the payment link."
          actions={
            <Button variant="outline" size="lg" asChild>
              <Link href={`/pay/${link.token}`}>Back to payment</Link>
            </Button>
          }
        />
      </DoneShellInner>
    </AppShell>
  );
}

function DoneShellInner({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-md">{children}</div>;
}
