"use client";

import { useRouter } from "next/navigation";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useLogout } from "@/lib/hooks/use-logout";
import { useAuthStore } from "@/lib/stores/auth";
import { safeNext } from "@/lib/utils/safe-next";
import {
  VerifiedContactField,
  type VerifiedContact,
} from "@/components/shared/verified-contact-field";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

const NEXT_STORAGE_KEY = "nidlo:auth:next";

/**
 * Asks an account created with a phone number for a verified email before
 * anything else, because phone sign-in is being retired.
 */
export function AddEmailForm() {
  const router = useRouter();
  const { user, isLoading } = useAuthGuard();
  const setUser = useAuthStore((s) => s.setUser);
  const { logout, loading: signingOut } = useLogout();

  const heading = (
    <header className="mb-7">
      <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
        Add your email
      </h1>
      <p className="text-muted-foreground text-p1 mt-1.5">
        Phone sign-in is going away. Add an email so you can keep signing in
        with a code, Google or Apple.
      </p>
    </header>
  );

  const handleVerified = (contact: VerifiedContact) => {
    if (!user) return;
    setUser({
      ...user,
      email: contact.email,
      emailVerifiedAt: contact.emailVerifiedAt,
    });

    const rawNext = sessionStorage.getItem(NEXT_STORAGE_KEY);
    sessionStorage.removeItem(NEXT_STORAGE_KEY);
    router.replace(user.isOnboarded ? safeNext(rawNext) : "/auth/role");
  };

  if (isLoading || !user) {
    return (
      <GlassCard variant="solid" className="p-6 sm:p-8">
        {heading}
        <Skeleton className="h-5 w-28" />
        <Skeleton className="mt-2 h-11 w-full rounded-lg" />
        <Skeleton className="mt-2 h-4 w-64 max-w-full" />
        <Skeleton className="mt-6 h-13 w-full rounded-lg" />
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="solid" className="p-6 sm:p-8">
      {heading}

      <VerifiedContactField
        channel="EMAIL"
        current={null}
        label="Email address"
        hint="We'll send a 6-digit code to confirm it's yours."
        onVerified={handleVerified}
      />

      <Button
        type="button"
        variant="ghost"
        size="lg"
        className="text-muted-foreground mt-6 w-full"
        loading={signingOut}
        loadingLabel="Signing out..."
        onClick={() => void logout()}
      >
        Sign out
      </Button>
    </GlassCard>
  );
}
