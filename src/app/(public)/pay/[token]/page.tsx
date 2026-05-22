"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, XCircle } from "lucide-react";

import { useAuthStore } from "@/lib/stores/auth";
import { usePaymentLinkByToken } from "@/lib/hooks/use-orders";
import { useInitiatePaymentByLink } from "@/lib/hooks/use-payments";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentMethodSelector } from "@/components/payment/payment-method-selector";
import { OtpVerification } from "@/components/payment/otp-verification";
import { MomoPendingScreen } from "@/components/payment/momo-pending-screen";
import { formatPesewasShort } from "@/lib/utils/order";
import type { PaymentMethodValue } from "@/types/graphql";

type PayStep =
  | "amount"
  | "method"
  | "otp"
  | "momo-pending"
  | "success"
  | "failed";

/**
 * Slice 3b: anonymous pay-by-link landing page.
 *
 * Anyone with the URL can pay - no app account, no sign-in. We collect
 * a phone + network, hit initiatePaymentByLink, then either prompt OTP
 * (Moolre first-time payer) or wait for the USSD prompt to settle.
 * Auth-aware: signed-in viewers see the same form, but we don't ask
 * them to sign in again either.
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
  const { link, loading: linkLoading, refetch } = usePaymentLinkByToken(token);
  const { initiatePaymentByLink, loading: initiating } =
    useInitiatePaymentByLink();

  const [step, setStep] = useState<PayStep>("amount");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingMethod, setPendingMethod] = useState<PaymentMethodValue | null>(
    null
  );
  const [pendingPhone, setPendingPhone] = useState<string | undefined>();
  const [pendingReference, setPendingReference] = useState<string | null>(null);
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);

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

  const callbackPath = `/pay/${token}`;
  const callbackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${callbackPath}`
      : callbackPath;

  const handleMethodSelected = async (
    method: PaymentMethodValue,
    phone?: string
  ): Promise<void> => {
    if (!phone) {
      setErrorMessage("Enter the MoMo number that should pay.");
      return;
    }
    setErrorMessage(null);
    setPendingMethod(method);
    setPendingPhone(phone);

    try {
      const result = await initiatePaymentByLink({
        token,
        method,
        callbackUrl,
        phone,
      });
      if (result === null) {
        setErrorMessage("Couldn't start the payment. Try again.");
        return;
      }

      setPendingReference(result.payment.reference);
      if (result.requiresOtp && result.sessionId !== null) {
        setOtpSessionId(result.sessionId);
        setStep("otp");
      } else if (result.isMomo) {
        setStep("momo-pending");
      } else {
        // Card / hosted-page flows would redirect here (deferred).
        setStep("momo-pending");
      }
    } catch (err) {
      setErrorMessage(extractErrorMessage(err));
    }
  };

  const handleOtpSubmit = async (otp: string): Promise<void> => {
    setErrorMessage(null);
    if (
      pendingMethod === null ||
      pendingPhone === undefined ||
      otpSessionId === null
    ) {
      setErrorMessage("Session expired - start over.");
      setStep("amount");
      return;
    }
    try {
      const result = await initiatePaymentByLink({
        token,
        method: pendingMethod,
        callbackUrl,
        phone: pendingPhone,
        otp,
        sessionId: otpSessionId,
      });
      if (result === null) {
        setErrorMessage("OTP submission failed. Try again.");
        return;
      }
      setPendingReference(result.payment.reference);
      setStep("momo-pending");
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
          We send the prompt straight to the MoMo number you pick - the money
          routes through to the designer&apos;s wallet, Nidlo never holds it.
        </p>
      </GlassCard>

      {!isAuthenticated && step === "amount" && (
        <p
          className="text-muted-foreground mt-3 text-xs"
          data-testid="anon-no-signin-hint"
        >
          No app account needed - just enter your MoMo number below.
        </p>
      )}

      {errorMessage !== null && (
        <p className="text-status-error-fg mt-3 text-sm" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="mt-5">
        {step === "amount" && (
          <PaymentMethodSelector
            onSelect={handleMethodSelected}
            loading={initiating}
          />
        )}

        {step === "otp" && pendingMethod !== null && (
          <OtpVerification
            phone={pendingPhone}
            onSubmit={handleOtpSubmit}
            loading={initiating}
          />
        )}

        {step === "momo-pending" &&
          pendingReference !== null &&
          pendingMethod !== null && (
            <MomoPendingScreen
              reference={pendingReference}
              method={pendingMethod}
              amount={link.amountPesewas}
              phone={pendingPhone}
              onSuccess={() => {
                setStep("success");
                refetch();
              }}
              onFailed={() => setStep("failed")}
              onTimeout={() => setStep("failed")}
            />
          )}

        {step === "success" && (
          <GlassCard
            variant="solid"
            className="flex flex-col items-center py-10 text-center"
            data-testid="pay-success"
          >
            <span className="bg-status-success-soft text-status-success-fg flex size-12 items-center justify-center rounded-2xl">
              <CheckCircle2 className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
              Payment received.
            </h2>
            <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
              The designer has been notified. You can close this page now.
            </p>
          </GlassCard>
        )}

        {step === "failed" && (
          <GlassCard
            variant="solid"
            className="flex flex-col items-center py-10 text-center"
            data-testid="pay-failed"
          >
            <span className="bg-status-error-soft text-status-error-fg flex size-12 items-center justify-center rounded-2xl">
              <XCircle className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="text-display mt-4 text-xl font-semibold tracking-tight">
              The payment did not go through.
            </h2>
            <p className="text-muted-foreground mx-auto mt-2 max-w-xs text-sm">
              No charge was made. Try again, or ask the designer for a fresh
              link.
            </p>
            <Button
              variant="ghost"
              className="mt-5"
              onClick={() => {
                setStep("amount");
                setPendingReference(null);
                setOtpSessionId(null);
                setErrorMessage(null);
              }}
            >
              Try again
            </Button>
          </GlassCard>
        )}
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
