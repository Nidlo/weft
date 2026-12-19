"use client";

import { Suspense, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { REQUEST_EMAIL_OTP } from "@/lib/graphql/mutations/auth";
import type { RequestEmailOtpData } from "@/types/graphql";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { useGuestGuard } from "@/lib/hooks/use-guest-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

// Shared with the other sign-in pages so the `?next=` deep-link target
// survives the channel switch and the OTP redirect into /auth/verify.
const NEXT_STORAGE_KEY = "nidlo:auth:next";
const PENDING_EMAIL_KEY = "nidlo:auth:pendingEmail";
const PENDING_CHANNEL_KEY = "nidlo:auth:pendingChannel";
const SEND_FAILED = "Couldn't send your code. Try again.";

export function EmailAuthForm() {
  return (
    <Suspense fallback={null}>
      <EmailAuthContent />
    </Suspense>
  );
}

function EmailAuthContent() {
  const { isGuest, isLoading } = useGuestGuard();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [requestEmailOtp, { loading }] = useMutation(REQUEST_EMAIL_OTP);

  // Persist ?next= the same way phone-form does so the email path
  // honours deep-links from emails / push / SMS.
  useEffect(() => {
    const next = searchParams?.get("next");
    if (next && next.startsWith("/")) {
      sessionStorage.setItem(NEXT_STORAGE_KEY, next);
    }
  }, [searchParams]);

  // Cheap client-side validity check for instant field feedback. The
  // server-side validator is the source of truth.
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!looksLikeEmail) {
      setEmailError("Enter a valid email");
      inputRef.current?.focus();
      return;
    }

    try {
      const { data } = await requestEmailOtp({ variables: { email: trimmed } });
      const result = data as RequestEmailOtpData | undefined;

      if (result?.requestEmailOtp.success) {
        toast.success("Verification code sent to your email.");
        // Email + channel marker handed off via sessionStorage so they
        // stay out of URLs, history, access logs, and Referer headers.
        sessionStorage.setItem(PENDING_EMAIL_KEY, trimmed);
        sessionStorage.setItem(PENDING_CHANNEL_KEY, "email");
        router.push("/auth/verify");
      } else {
        toast.error(result?.requestEmailOtp.message || SEND_FAILED);
      }
    } catch (error) {
      toast.error(serverErrorMessage(error, SEND_FAILED));
    }
  };

  if (isLoading || !isGuest) {
    return (
      <GlassCard variant="solid" className="p-8">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-2 h-4 w-64" />
        <Skeleton className="mt-8 h-11 w-full rounded-lg" />
        <Skeleton className="mt-4 h-13 w-full rounded-lg" />
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="solid" className="p-8">
      <header className="mb-7">
        <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
          Welcome back.
        </h1>
        <p className="text-muted-foreground text-p1 mt-1.5">
          We&apos;ll email you a 6-digit code. You can add your phone later in
          your profile.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field
          htmlFor="email-input"
          label="Email address"
          required
          error={emailError}
        >
          <Input
            ref={inputRef}
            type="email"
            inputMode="email"
            placeholder="ama@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setEmailError(null);
            }}
            autoFocus
            autoComplete="email"
            className="text-p3 md:text-p3 h-11"
          />
        </Field>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={loading}
          loadingLabel="Sending..."
        >
          Send verification code
          <ArrowRight className="size-4" aria-hidden />
        </Button>
      </form>

      <p className="text-muted-foreground text-p2 mt-6 text-center">
        Prefer Google or Apple?{" "}
        <Link
          href="/auth"
          className="text-foreground/80 focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          See all sign-in options
        </Link>
      </p>

      <p className="text-muted-foreground text-p2 mt-7 text-center">
        By continuing you agree to our{" "}
        <a
          href="/terms"
          className="text-foreground/80 focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          Terms
        </a>{" "}
        and{" "}
        <a
          href="/privacy"
          className="text-foreground/80 focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          Privacy
        </a>
        .
      </p>
    </GlassCard>
  );
}
