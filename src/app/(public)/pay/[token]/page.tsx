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

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { usePaymentLinkByToken } from "@/lib/hooks/use-orders";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPesewasShort } from "@/lib/utils/order";

/**
 * Slice 2: pay-by-link landing page. Currently gated to logged-in users
 * (the backend query is `@guard`). Slice 3 lifts the guard and adds the
 * unauthenticated initiate-payment-by-link flow underneath.
 */
export default function PayByTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell>
          <PayShell>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-4 h-32 w-full" />
          </PayShell>
        </AppShell>
      }
    >
      <PayByTokenContent params={params} />
    </Suspense>
  );
}

function PayByTokenContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const { link, loading } = usePaymentLinkByToken(token);

  if (!isReady || loading) {
    return (
      <AppShell>
        <PayShell>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-4 h-32 w-full" />
        </PayShell>
      </AppShell>
    );
  }

  if (link === null) {
    return (
      <AppShell>
        <PayShell>
          <ErrorCard
            tone="missing"
            title="This payment link is no longer valid."
            body="The link may have been revoked, already paid, or copied incorrectly. Ask the designer for a fresh link."
          />
        </PayShell>
      </AppShell>
    );
  }

  if (link.status === "revoked") {
    return (
      <AppShell>
        <PayShell>
          <ErrorCard
            tone="revoked"
            title="The designer revoked this link."
            body="Ask them for a fresh one if you still need to pay this installment."
          />
        </PayShell>
      </AppShell>
    );
  }

  if (link.status === "used") {
    return (
      <AppShell>
        <PayShell>
          <ErrorCard
            tone="used"
            title="This link has already been paid."
            body="No further action needed. Your designer has been notified."
          />
        </PayShell>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PayShell>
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
            Paying this through the app routes the money straight to the
            designer&apos;s MoMo wallet.
          </p>
        </GlassCard>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Not now
            </Link>
          </Button>
          <Button asChild>
            <Link href={`/orders/${link.orderId}/pay`}>
              <Wallet className="h-4 w-4" aria-hidden />
              Pay now
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </Button>
        </div>
      </PayShell>
    </AppShell>
  );
}

function PayShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-md py-10">{children}</div>;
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
        <Link href="/dashboard">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to dashboard
        </Link>
      </Button>
    </GlassCard>
  );
}
