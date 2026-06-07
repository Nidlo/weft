"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, XCircle } from "lucide-react";

import { useAuthStore } from "@/lib/stores/auth";
import { usePaymentLinkByToken } from "@/lib/hooks/use-orders";
import { useInitiatePaymentByLink } from "@/lib/hooks/use-payments";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentMethodSelector } from "@/components/payment/payment-method-selector";
import { formatPesewasShort } from "@/lib/utils/order";
import type { PaymentMethodValue } from "@/types/graphql";

/**
 * Anonymous pay-by-link landing page (the URL a designer shares over
 * WhatsApp / Telegram / SMS). The recipient picks a method + types
 * their MoMo number, then we hand off to the gateway's hosted checkout
 * for the actual USSD prompt / card capture. They land back at
 * /pay/{token}/done after the hosted session ends.
 *
 * Single headline figure: the total the client actually pays. The
 * fee breakdown lives on the in-app PaymentSection where accountability
 * matters; on the shared page it just made the surface feel
 * transactional and confusing.
 */
export function PayByTokenClient({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell>
          <PayShellInner>
            <PayLoading />
          </PayShellInner>
        </AppShell>
      }
    >
      <PayByTokenContent params={params} />
    </Suspense>
  );
}

/**
 * Loading state for the pay surface. Renders the static "Pay your designer"
 * eyebrow as real text so there's an LCP candidate on screen immediately,
 * instead of waiting for the link query to resolve a contentful element.
 */
function PayLoading() {
  return (
    <>
      <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
        Pay your designer
      </p>
      <Skeleton className="mt-2 h-9 w-48" />
      <Skeleton className="mt-5 h-40 w-full rounded-2xl" />
    </>
  );
}

function PayByTokenContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const { link, loading: linkLoading } = usePaymentLinkByToken(token);
  const { initiatePaymentByLink, loading: initiating } =
    useInitiatePaymentByLink();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (linkLoading || !hasHydrated) {
    return (
      <AppShell>
        <PayShellInner>
          <PayLoading />
        </PayShellInner>
      </AppShell>
    );
  }

  if (link === null) {
    return (
      <AppShell>
        <PayShellInner>
          <ErrorCard
            tone="missing"
            title="This payment link is no longer valid."
            body="The link may have been revoked, already paid, or copied incorrectly. Ask the designer for a fresh link."
          />
        </PayShellInner>
      </AppShell>
    );
  }

  if (link.status === "revoked") {
    return (
      <AppShell>
        <PayShellInner>
          <ErrorCard
            tone="revoked"
            title="The designer revoked this link."
            body="Ask them for a fresh one if you still need to pay this installment."
          />
        </PayShellInner>
      </AppShell>
    );
  }

  if (link.status === "used") {
    return (
      <AppShell>
        <PayShellInner>
          <ErrorCard
            tone="used"
            title="This link has already been paid."
            body="No further action needed. The designer has been notified."
          />
        </PayShellInner>
      </AppShell>
    );
  }

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://nidlo.com";
  const redirectUrl = `${origin}/pay/${token}/done`;

  const handleProceed = async (
    method: PaymentMethodValue,
    phone?: string
  ): Promise<void> => {
    setErrorMessage(null);
    try {
      const result = await initiatePaymentByLink({
        token,
        method,
        phone,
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
    <AppShell>
      <PayShellInner>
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
          <p
            className="text-display mt-2 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl"
            data-testid="pay-total"
          >
            {formatPesewasShort(link.totalChargedPesewas)}
          </p>

          <p className="text-muted-foreground mt-3 text-sm">
            Pick how you want to pay and enter your number. We&apos;ll hand off
            to a secure checkout to finish - the money routes straight to the
            designer&apos;s wallet, Nidlo never holds it.
          </p>
        </GlassCard>

        {errorMessage !== null && (
          <p className="text-status-error-fg mt-3 text-sm" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="mt-5" data-testid="pay-method-selector">
          <PaymentMethodSelector
            onSelect={handleProceed}
            loading={initiating}
          />
        </div>

        <div className="mt-3 text-center">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Not now
            </Link>
          </Button>
        </div>
      </PayShellInner>
    </AppShell>
  );
}

function PayShellInner({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-md">{children}</div>;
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
