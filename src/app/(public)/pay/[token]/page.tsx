"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Wallet,
  XCircle,
} from "lucide-react";

import { useAuthStore } from "@/lib/stores/auth";
import { usePaymentLinkByToken } from "@/lib/hooks/use-orders";
import { useInitiatePaymentByLink } from "@/lib/hooks/use-payments";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPesewasShort } from "@/lib/utils/order";

/**
 * Slice 6: anonymous pay-by-link landing page.
 *
 * Single "Pay now" button. On click, calls initiatePaymentByLink which
 * returns a Moolre-hosted POS page URL; the FE redirects there. Moolre
 * handles MoMo network selection, OTP, PIN entry, card payments, and
 * the wait state. The webhook closes the Payment row out + flips the
 * link to `used` independently of where the browser is.
 *
 * No phone form, no OTP step, no polling on our side. The customer
 * lands back at /pay/{token}/done after Moolre's session ends, and
 * the link's status tells the page what happened.
 */
export default function PayByTokenPage({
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
      <PayByTokenContent params={params} />
    </Suspense>
  );
}

function PayByTokenContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const { link, loading: linkLoading } = usePaymentLinkByToken(token);
  const { initiatePaymentByLink, loading: initiating } =
    useInitiatePaymentByLink();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (linkLoading || !hasHydrated) {
    return (
      <PublicChrome>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-4 h-32 w-full" />
      </PublicChrome>
    );
  }

  if (link === null) {
    return (
      <PublicChrome>
        <ErrorCard
          tone="missing"
          title="This payment link is no longer valid."
          body="The link may have been revoked, already paid, or copied incorrectly. Ask the designer for a fresh link."
        />
      </PublicChrome>
    );
  }

  if (link.status === "revoked") {
    return (
      <PublicChrome>
        <ErrorCard
          tone="revoked"
          title="The designer revoked this link."
          body="Ask them for a fresh one if you still need to pay this installment."
        />
      </PublicChrome>
    );
  }

  if (link.status === "used") {
    return (
      <PublicChrome>
        <ErrorCard
          tone="used"
          title="This link has already been paid."
          body="No further action needed. The designer has been notified."
        />
      </PublicChrome>
    );
  }

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://nidlo.com";
  const callbackUrl = `${origin}/api/webhooks/moolre`;
  const redirectUrl = `${origin}/pay/${token}/done`;

  const onPay = async (): Promise<void> => {
    setErrorMessage(null);
    try {
      const result = await initiatePaymentByLink({
        token,
        // Method is a hint - Moolre's hosted page lets the customer
        // pick again. We pass a default so the BE knows to use Moolre
        // (not card-only) on initial creation.
        method: "momo_mtn",
        callbackUrl,
        redirectUrl,
      });
      if (result === null) {
        setErrorMessage("Couldn't start the payment. Try again.");
        return;
      }
      if (result.authorizationUrl === null) {
        setErrorMessage(
          "Payment service didn't return a checkout URL. Try again in a moment."
        );
        return;
      }
      window.location.href = result.authorizationUrl;
    } catch (err) {
      setErrorMessage(extractErrorMessage(err));
    }
  };

  return (
    <PublicChrome>
      <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
        Pay your designer
      </p>
      <h1 className="text-display mt-2 text-3xl font-semibold tracking-tight">
        {link.label}
      </h1>

      <GlassCard variant="solid" className="bg-thread-mesh mt-5 p-5 sm:p-6">
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em] uppercase">
          Amount due
        </p>
        <p className="text-display mt-2 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
          {formatPesewasShort(link.amountPesewas)}
        </p>
        <p className="text-muted-foreground mt-3 text-sm">
          You&apos;ll continue on Moolre&apos;s secure POS page to pick MoMo or
          card and approve the payment. The money routes straight to the
          designer&apos;s wallet - Nidlo never holds it.
        </p>
      </GlassCard>

      {!isAuthenticated && (
        <p
          className="text-muted-foreground mt-3 text-xs"
          data-testid="anon-no-signin-hint"
        >
          No app account needed.
        </p>
      )}

      {errorMessage !== null && (
        <p className="text-status-error-fg mt-3 text-sm" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" asChild>
          <Link href="/">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Not now
          </Link>
        </Button>
        <Button onClick={onPay} disabled={initiating} data-testid="pay-now-btn">
          <Wallet className="h-4 w-4" aria-hidden />
          {initiating ? "Opening checkout..." : "Pay now"}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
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

function ErrorCard({
  tone,
  title,
  body,
}: {
  tone: "missing" | "revoked" | "used";
  title: string;
  body: string;
}) {
  const Icon =
    tone === "used"
      ? CheckCircle2
      : tone === "revoked"
        ? XCircle
        : AlertTriangle;

  return (
    <GlassCard
      variant="solid"
      className="flex flex-col items-center py-10 text-center"
    >
      <span
        className={
          tone === "used"
            ? "bg-status-success-soft text-status-success-fg flex size-12 items-center justify-center rounded-2xl"
            : tone === "revoked"
              ? "bg-secondary text-muted-foreground flex size-12 items-center justify-center rounded-2xl"
              : "bg-status-warning-soft text-status-warning-fg flex size-12 items-center justify-center rounded-2xl"
        }
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
        {body}
      </p>
      <Button variant="ghost" asChild className="mt-5">
        <Link href="/">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Go home
        </Link>
      </Button>
    </GlassCard>
  );
}

function extractErrorMessage(err: unknown): string {
  if (
    err !== null &&
    typeof err === "object" &&
    "graphQLErrors" in err &&
    Array.isArray((err as { graphQLErrors?: unknown[] }).graphQLErrors)
  ) {
    const gqlErrors = (
      err as {
        graphQLErrors: Array<{
          message?: string;
          extensions?: { validation?: Record<string, string[]> };
        }>;
      }
    ).graphQLErrors;
    const validation = gqlErrors[0]?.extensions?.validation;
    if (validation) {
      const flat = Object.values(validation).flat();
      if (flat.length > 0) return flat[0];
    }
    if (gqlErrors[0]?.message) return gqlErrors[0].message;
  }
  if (err instanceof Error) return err.message;
  return "Couldn't start the payment. Try again.";
}
