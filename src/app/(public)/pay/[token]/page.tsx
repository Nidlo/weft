"use client";

import { Suspense, use } from "react";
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
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPesewasShort } from "@/lib/utils/order";

/**
 * Public payment-link landing page. Anyone with the URL lands here -
 * no app account required (Slice 3a opened the BE query up). The
 * actual pay-now CTA still routes to the in-app flow for now;
 * Slice 3b will wire up the anonymous initiate-payment-by-link
 * mutation so the page can take payment without a sign-in step.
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
  const { link, loading } = usePaymentLinkByToken(token);

  if (loading || !hasHydrated) {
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

  // Active link. CTA routes into the in-app pay flow; anonymous users
  // will be prompted to sign in there (Slice 3b removes that step).
  const payHref = `/orders/${link.orderId}/pay`;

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
          Paying this routes the money straight to the designer&apos;s MoMo
          wallet - Nidlo never holds it.
        </p>
      </GlassCard>

      {!isAuthenticated && (
        <p
          className="text-muted-foreground mt-3 text-xs"
          data-testid="anon-signin-hint"
        >
          You&apos;ll be asked to sign in (or create a quick account) before we
          send the MoMo prompt.
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" asChild>
          <Link href={isAuthenticated ? "/dashboard" : "/"}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Not now
          </Link>
        </Button>
        <Button asChild>
          <Link href={payHref}>
            <Wallet className="h-4 w-4" aria-hidden />
            Pay now
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </Button>
      </div>
    </PublicChrome>
  );
}

// Minimal public chrome - just the Nidlo wordmark and a centered card.
// No sidebar / auth widgets / search; this page is meant to be opened
// from a WhatsApp / SMS link by someone who may not have an account.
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
