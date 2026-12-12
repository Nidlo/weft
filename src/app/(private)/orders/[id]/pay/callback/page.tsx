"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { usePaymentStatus } from "@/lib/hooks/use-payments";
import { AppShell } from "@/components/layout/app-shell";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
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
        <p className="text-muted-foreground text-sm">{message}</p>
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
  const [pollStartedAt, setPollStartedAt] = useState<number | null>(null);
  const [pollExpired, setPollExpired] = useState(false);

  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const pending = pollStartedAt !== null && !pollExpired;
  const { payment, loading, error } = usePaymentStatus(reference, {
    pollInterval: pending ? PENDING_POLL_MS : 0,
  });
  const status = payment?.status;

  useEffect(() => {
    if (status === "pending" && pollStartedAt === null) {
      setPollStartedAt(Date.now());
    }
  }, [status, pollStartedAt]);

  useEffect(() => {
    if (pollStartedAt === null || status !== "pending") return;
    const remaining = PENDING_POLL_BUDGET_MS - (Date.now() - pollStartedAt);
    const timer = setTimeout(
      () => setPollExpired(true),
      Math.max(0, remaining)
    );
    return () => clearTimeout(timer);
  }, [pollStartedAt, status]);

  const backToOrder = () => router.push(`/orders/${orderId}`);

  if (!isReady) return <Verifying />;

  if (!reference) {
    return (
      <Outcome
        tone="error"
        title="We couldn't tell which payment this was"
        body="The payment page didn't send us a reference. Open the order to check its payment status."
        actions={<Button onClick={backToOrder}>Back to Order</Button>}
      />
    );
  }

  if (error) {
    return (
      <Outcome
        tone="error"
        title="We couldn't check this payment right now"
        body="Your payment may still go through. Open the order in a moment to see its status."
        actions={<Button onClick={backToOrder}>Back to Order</Button>}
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
        title="We couldn't verify that payment"
        body="This confirmation link doesn't match this order. Open the order to check its current payment status."
        actions={<Button onClick={backToOrder}>Back to Order</Button>}
      />
    );
  }

  if (payment.status === "success") {
    return (
      <Outcome
        tone="success"
        title="Payment Successful"
        body={
          <>
            <strong>{formatPesewas(payment.amount)}</strong> has been received.
          </>
        }
        actions={<Button onClick={backToOrder}>Back to Order</Button>}
      />
    );
  }

  if (payment.status === "pending") {
    if (!pollExpired) return <Verifying message="Confirming your payment..." />;

    return (
      <Outcome
        tone="pending"
        title="Still confirming your payment"
        body="Your mobile money provider hasn't confirmed it yet. Don't pay again: the order updates by itself once it's confirmed."
        actions={<Button onClick={backToOrder}>Back to Order</Button>}
      />
    );
  }

  if (payment.status === "refunded") {
    return (
      <Outcome
        tone="pending"
        title="This payment was refunded"
        body="Open the order to see what's still owed."
        actions={<Button onClick={backToOrder}>Back to Order</Button>}
      />
    );
  }

  return (
    <Outcome
      tone="error"
      title="Payment Failed"
      body="Your payment could not be processed. You have not been charged for it."
      actions={
        <>
          <Button
            onClick={() =>
              router.push(`/orders/${orderId}/pay?type=${payment.type}`)
            }
          >
            Try Again
          </Button>
          <Button variant="outline" onClick={backToOrder}>
            Back to Order
          </Button>
        </>
      }
    />
  );
}

function Outcome({
  tone,
  title,
  body,
  actions,
}: {
  tone: "success" | "error" | "pending";
  title: string;
  body: React.ReactNode;
  actions: React.ReactNode;
}) {
  const icon = {
    success: (
      <div className="bg-status-success-soft flex h-20 w-20 items-center justify-center rounded-full">
        <CheckCircle2 className="text-status-success h-10 w-10" />
      </div>
    ),
    error: (
      <div className="bg-status-error-soft flex h-20 w-20 items-center justify-center rounded-full">
        <XCircle className="text-status-error h-10 w-10" />
      </div>
    ),
    pending: (
      <div className="bg-muted flex h-20 w-20 items-center justify-center rounded-full">
        <Clock className="text-muted-foreground h-10 w-10" />
      </div>
    ),
  }[tone];

  return (
    <AppShell>
      <div className="mx-auto max-w-md">
        <div className="flex flex-col items-center space-y-6 py-8 text-center">
          {icon}
          <div className="space-y-2">
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="text-muted-foreground text-sm">{body}</p>
          </div>
          <div className="flex gap-3">{actions}</div>
        </div>
      </div>
    </AppShell>
  );
}
