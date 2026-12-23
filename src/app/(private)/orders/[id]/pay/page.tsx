"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useOrder } from "@/lib/hooks/use-orders";
import { useInitiatePayment } from "@/lib/hooks/use-payments";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { PaymentMethodSelector } from "@/components/payment/payment-method-selector";
import { OtpVerification } from "@/components/payment/otp-verification";
import { MomoPendingScreen } from "@/components/payment/momo-pending-screen";
import { formatPesewas } from "@/lib/utils/order";
import type { PaymentMethodValue } from "@/types/graphql";

type PayStep = "method" | "otp" | "momo-pending";

export default function PaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PaySkeleton />}>
      <PaymentPageContent params={params} />
    </Suspense>
  );
}

function PaymentPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id: orderId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentType = (searchParams.get("type") ?? "deposit") as
    | "deposit"
    | "balance";
  const scheduleItemId = searchParams.get("scheduleItemId");

  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const { order, loading: orderLoading } = useOrder(orderId);
  const { initiatePayment, loading: initiating } = useInitiatePayment();

  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<PayStep>("method");
  const [pendingMethod, setPendingMethod] = useState<PaymentMethodValue | null>(
    null
  );
  const [pendingPhone, setPendingPhone] = useState<string | undefined>(
    undefined
  );
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [paymentReference, setPaymentReference] = useState<string | null>(null);

  const confirmedPrice = order?.confirmedPrice ?? 0;
  const summary = order?.paymentSummary;
  // When the URL targets a specific installment, prefer that
  // installment's owed amount. Falls back to the legacy
  // deposit/balance buckets otherwise.
  const installment = scheduleItemId
    ? summary?.installments.find((i) => i.scheduleItemId === scheduleItemId)
    : null;
  // Always trust server-computed amounts - never reconstruct money client-side.
  const amount = installment
    ? installment.owedPesewas
    : summary
      ? paymentType === "deposit"
        ? summary.depositOwed
        : summary.balanceOwed
      : null;

  const callbackPath = `/orders/${orderId}/pay/callback`;

  const handleInitiationResult = (
    result: {
      authorizationUrl: string | null;
      requiresOtp: boolean;
      sessionId: string | null;
      isMomo: boolean;
      payment: { reference: string };
    } | null
  ) => {
    if (!result) return;

    if (result.authorizationUrl) {
      window.location.href = result.authorizationUrl;
      return;
    }

    if (result.requiresOtp && result.sessionId) {
      setOtpSessionId(result.sessionId);
      setStep("otp");
      return;
    }

    if (result.isMomo) {
      setPaymentReference(result.payment.reference);
      setStep("momo-pending");
      return;
    }

    setError("Payment couldn't be started. Please try a different method.");
  };

  const handleMethodSelect = async (
    method: PaymentMethodValue,
    phoneNumber?: string
  ) => {
    setError(null);
    setPendingMethod(method);
    setPendingPhone(phoneNumber);

    const callbackUrl = `${window.location.origin}${callbackPath}`;

    try {
      const result = await initiatePayment({
        orderId,
        type: paymentType,
        method,
        callbackUrl,
        phone: phoneNumber,
        scheduleItemId: scheduleItemId ?? undefined,
      });

      handleInitiationResult(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Payment initiation failed. Please try again.";
      setError(message);
    }
  };

  const handleOtpSubmit = async (otp: string) => {
    if (!pendingMethod || !otpSessionId) return;
    setError(null);

    const callbackUrl = `${window.location.origin}${callbackPath}`;

    try {
      const result = await initiatePayment({
        orderId,
        type: paymentType,
        method: pendingMethod,
        callbackUrl,
        phone: pendingPhone,
        otp,
        sessionId: otpSessionId,
      });

      handleInitiationResult(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "OTP verification failed. Please try again.";
      setError(message);
    }
  };

  if (!isReady || !user || orderLoading) {
    return <PaySkeleton paymentType={paymentType} />;
  }

  if (!order || !order.confirmedPrice) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md py-12 text-center">
          <h1 className="text-display text-h3 font-semibold tracking-tight">
            Order not found or price not confirmed.
          </h1>
          <Button variant="outline" size="lg" asChild className="mt-6">
            <Link href="/orders">Back to Orders</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  // Don't render the form until the server has resolved the payment summary.
  if (amount === null) {
    return <PaySkeleton paymentType={paymentType} />;
  }

  if (amount <= 0) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md space-y-6">
          <BackToOrderLink orderId={orderId} />
          <div className="py-8 text-center">
            <h1 className="text-display text-h3 font-semibold tracking-tight">
              {paymentType === "deposit" ? "Deposit" : "Balance"} Already Paid
            </h1>
            <p className="text-muted-foreground text-p1 mt-1.5">
              This payment phase has been fully covered.
            </p>
            <Button variant="outline" size="lg" asChild className="mt-6">
              <Link href={`/orders/${orderId}`}>Back to Order</Link>
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md space-y-6">
        <BackToOrderLink orderId={orderId} />

        <div>
          <h1 className="text-display text-h1 leading-tight font-semibold tracking-tight">
            Pay {paymentType === "deposit" ? "Deposit" : "Balance"}
          </h1>
          <p className="text-muted-foreground text-p1 mt-1.5">
            Amount: <strong>{formatPesewas(amount)}</strong>
            {paymentType === "deposit" && (
              <> (50% of {formatPesewas(confirmedPrice)})</>
            )}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="border-status-error-soft bg-status-error-soft/40 text-status-error-fg text-p1 rounded-xl border p-4"
          >
            {error}
          </div>
        )}

        {step === "method" && (
          <PaymentMethodSelector
            onSelect={handleMethodSelect}
            loading={initiating}
            defaultPhone={user.phone ?? undefined}
          />
        )}

        {step === "otp" && (
          <OtpVerification
            phone={pendingPhone}
            onSubmit={handleOtpSubmit}
            onResend={
              pendingMethod
                ? () => handleMethodSelect(pendingMethod, pendingPhone)
                : undefined
            }
            loading={initiating}
            resending={initiating}
            error={error}
          />
        )}

        {step === "momo-pending" && paymentReference && pendingMethod && (
          <MomoPendingScreen
            reference={paymentReference}
            method={pendingMethod}
            amount={amount}
            phone={pendingPhone}
            onSuccess={() =>
              router.replace(`${callbackPath}?reference=${paymentReference}`)
            }
            onFailed={() => {
              setError("Payment failed or was declined. Please try again.");
              setStep("method");
              setPaymentReference(null);
            }}
            onTimeout={() => {
              setError(
                "Payment timed out. Please try again or use a different method."
              );
              setStep("method");
              setPaymentReference(null);
            }}
          />
        )}
      </div>
    </AppShell>
  );
}

function BackToOrderLink({ orderId }: { orderId: string }) {
  return (
    <Link
      href={`/orders/${orderId}`}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p1 relative inline-flex items-center gap-1.5 rounded-md transition-colors outline-none after:absolute after:-inset-x-1 after:-inset-y-3 focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Back to Order
    </Link>
  );
}

/** Pay-route placeholder that keeps the real heading so first paint is text. */
function PaySkeleton({ paymentType }: { paymentType?: "deposit" | "balance" }) {
  return (
    <AppShell>
      <div className="mx-auto max-w-md space-y-6" aria-busy="true">
        <Skeleton className="h-5 w-28" />
        <div>
          <h1 className="text-display text-h1 leading-tight font-semibold tracking-tight">
            {paymentType === "balance"
              ? "Pay Balance"
              : paymentType === "deposit"
                ? "Pay Deposit"
                : "Payment"}
          </h1>
          <Skeleton className="mt-2 h-5 w-48" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </AppShell>
  );
}
