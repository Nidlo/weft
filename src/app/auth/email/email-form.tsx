"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { ArrowRight, Mail } from "lucide-react";
import { toast } from "sonner";

import { REQUEST_EMAIL_OTP } from "@/lib/graphql/mutations/auth";
import type { RequestEmailOtpData } from "@/types/graphql";
import { useGuestGuard } from "@/lib/hooks/use-guest-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

// Shared with the other sign-in pages so the `?next=` deep-link target
// survives the channel switch and the OTP redirect into /auth/verify.
const NEXT_STORAGE_KEY = "nidlo:auth:next";
const PENDING_EMAIL_KEY = "nidlo:auth:pendingEmail";
const PENDING_CHANNEL_KEY = "nidlo:auth:pendingChannel";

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
  const [requestEmailOtp, { loading }] = useMutation(REQUEST_EMAIL_OTP);

  // Persist ?next= the same way phone-form does so the email path
  // honours deep-links from emails / push / SMS.
  useEffect(() => {
    const next = searchParams?.get("next");
    if (next && next.startsWith("/")) {
      sessionStorage.setItem(NEXT_STORAGE_KEY, next);
    }
  }, [searchParams]);

  // Cheap client-side validity check so the submit button stays
  // disabled until the input is at least plausibly an email. The
  // server-side validator is the source of truth; this just keeps
  // the UX snappy.
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!looksLikeEmail) {
      toast.error("Please enter a valid email address.");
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
        toast.error(result?.requestEmailOtp.message || "Failed to send code");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong";
      toast.error(message);
    }
  };

  if (isLoading || !isGuest) {
    return (
      <GlassCard variant="solid" className="p-8">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-2 h-4 w-64" />
        <Skeleton className="mt-8 h-12 w-full" />
        <Skeleton className="mt-3 h-12 w-full" />
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="solid" className="p-8">
      <header className="mb-7">
        <h1 className="text-display text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          Welcome back.
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm">
          We&apos;ll email you a 6-digit code. You can add your phone later in
          your profile.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label
          htmlFor="email-input"
          className="text-muted-foreground block text-[11px] font-semibold tracking-[0.16em] uppercase"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            id="email-input"
            type="email"
            inputMode="email"
            placeholder="ama@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            autoComplete="email"
            className="bg-background/60 h-12 rounded-xl pl-9 text-base font-medium"
          />
        </div>
        <Button
          type="submit"
          variant="luxe"
          size="lg"
          className="w-full"
          disabled={!looksLikeEmail}
          loading={loading}
          loadingLabel="Sending..."
        >
          Send verification code
          <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </form>

      <p className="text-muted-foreground mt-6 text-center text-xs">
        Prefer Google or Apple?{" "}
        <Link
          href="/auth"
          className="text-foreground/80 font-medium underline-offset-4 hover:underline"
        >
          See all sign-in options
        </Link>
      </p>

      <p className="text-muted-foreground mt-7 text-center text-xs">
        By continuing you agree to our{" "}
        <a
          href="/terms"
          className="text-foreground/80 font-medium underline-offset-4 hover:underline"
        >
          Terms
        </a>{" "}
        and{" "}
        <a
          href="/privacy"
          className="text-foreground/80 font-medium underline-offset-4 hover:underline"
        >
          Privacy
        </a>
        .
      </p>
    </GlassCard>
  );
}
