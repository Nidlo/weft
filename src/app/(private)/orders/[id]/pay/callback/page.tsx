"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { usePaymentStatus } from "@/lib/hooks/use-payments";
import { AppShell } from "@/components/layout/app-shell";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import { StitchLoader } from "@/components/ui/stitch-loader";
import { formatPesewas } from "@/lib/utils/order";

/** How often, and for how long, a pending payment is re-checked. */
const PENDING_POLL_MS = 3000;
const PENDING_POLL_BUDGET_MS = 90_000;

export default function PaymentCallbackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Verifying />}>
      <PaymentCallbackContent params={params} />
    </Suspense>
  );
}

function Verifying({ message = "Verifying your payment..." }) {
  return (
    <AppShell>
      <div className="flex flex-col items-center space-y-4 py-16 text-center">
        <StitchLoader size={32} tone="copper" />
        <p className="text-muted-foreground text-p3">{message}</p>
      </div>
    </AppShell>
  );
}

function PaymentCallbackContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: orderId } = use(params);
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");
  const router = useRouter();
  const [pollExpired, setPollExpired] = useState(false);

  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const [status, setStatus] = useState<string | null>(null);
  const { payment, loading, error } = usePaymentStatus(reference, {
    pollInterval: status === "pending" && !pollExpired ? PENDING_POLL_MS : 0,
  });
  if (payment?.status && payment.status !== status) {
    setStatus(payment.status);
  }

  // A pending payment is re-checked for a fixed budget, then the page says
  // it is still confirming instead of polling forever.
  useEffect(() => {
    if (status !== "pending") return;
    const timer = setTimeout(
      () => setPollExpired(true),
      PENDING_POLL_BUDGET_MS
    );
    return () => clearTimeout(timer);
  }, [status]);

  const backToOrder = () => router.push(`/orders/${orderId}`);

  if (!isReady) return <Verifying />;

  if (!reference) {
    return (
      <Outcome
        tone="error"
        tag="Unknown payment"
        title="We couldn't tell which payment this was"
        body="The payment page didn't send us a reference. Open the order to check its payment status."
        actions={
          <Button size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        }
      />
    );
  }

  if (error) {
    return (
      <Outcome
        tone="error"
        tag="Not checked"
        title="We couldn't check this payment right now"
        body="Your payment may still go through. Open the order in a moment to see its status."
        actions={
          <Button size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        }
      />
    );
  }

  if (loading && !payment) return <Verifying />;

  // The reference comes from the gateway via URL - without this guard, a
  // user holding any successful reference URL could render the success
  // page on someone else's /orders/<id>/pay/callback.
  if (!payment || payment.orderId !== orderId) {
    return (
      <Outcome
        tone="error"
        tag="Not verified"
        title="We couldn't verify that payment"
        body="This confirmation link doesn't match this order. Open the order to check its current payment status."
        actions={
          <Button size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        }
      />
    );
  }

  if (payment.status === "success") {
    return (
      <Outcome
        tone="success"
        tag="Paid"
        title="Payment Successful"
        body={
          <>
            <strong>{formatPesewas(payment.amount)}</strong> has been received.
          </>
        }
        actions={
          <Button size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        }
      />
    );
  }

  if (payment.status === "pending") {
    if (!pollExpired) return <Verifying message="Confirming your payment..." />;

    return (
      <Outcome
        tone="info"
        tag="Pending"
        title="Still confirming your payment"
        body="Your mobile money provider hasn't confirmed it yet. Don't pay again: the order updates by itself once it's confirmed."
        actions={
          <Button size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        }
      />
    );
  }

  if (payment.status === "refunded") {
    return (
      <Outcome
        tone="info"
        tag="Refunded"
        title="This payment was refunded"
        body="Open the order to see what's still owed."
        actions={
          <Button size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        }
      />
    );
  }

  return (
    <Outcome
      tone="error"
      tag="Failed"
      title="Payment Failed"
      body="Your payment could not be processed. You have not been charged for it."
      actions={
        <>
          <Button
            size="lg"
            onClick={() =>
              router.push(`/orders/${orderId}/pay?type=${payment.type}`)
            }
          >
            Try Again
          </Button>
          <Button variant="outline" size="lg" onClick={backToOrder}>
            Back to Order
          </Button>
        </>
      }
    />
  );
}

function Outcome({
  tone,
  tag,
  title,
  body,
  actions,
}: {
  tone: "success" | "error" | "info";
  tag: string;
  title: string;
  body: React.ReactNode;
  actions: React.ReactNode;
}) {
  const Icon = { success: CheckCircle2, error: XCircle, info: Clock }[tone];
  const tile = {
    success: "bg-status-success-soft text-status-success",
    error: "bg-status-error-soft text-status-error",
    info: "bg-status-info-soft text-status-info",
  }[tone];

  return (
    <AppShell>
      <GlassCard
        variant="solid"
        className="mx-auto flex max-w-md flex-col items-center gap-5 p-6 text-center sm:p-8"
      >
        <div
          className={cn(
            "flex size-20 items-center justify-center rounded-full",
            tile
          )}
        >
          <Icon className="size-10" aria-hidden />
        </div>
        <Badge variant={tone}>{tag}</Badge>
        <div className="space-y-2">
          <h1 className="text-display text-h3 font-semibold tracking-tight">
            {title}
          </h1>
          <p className="text-muted-foreground text-p3">{body}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">{actions}</div>
      </GlassCard>
    </AppShell>
  );
}
