"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { Mail } from "lucide-react";
import { toast } from "sonner";

import { SOCIAL_LOGIN } from "@/lib/graphql/mutations/auth";
import { AUTH_OPTIONS } from "@/lib/graphql/queries/auth";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import type { AuthOptionsData, SocialLoginData } from "@/types/graphql";
import { useAuthStore } from "@/lib/stores/auth";
import { useGuestGuard } from "@/lib/hooks/use-guest-guard";
import { useTourStore } from "@/lib/tour/use-tour";
import { filterTourProgress } from "@/lib/tour/filter-progress";
import { safeNext } from "@/lib/utils/safe-next";
import { buildClaimedToast } from "@/lib/utils/claimed-toast";
import { meToAuthUser, refreshAuthUser } from "@/lib/auth/auth-user";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { ThreadDivider } from "@/components/ui/thread-divider";
import { Skeleton } from "@/components/ui/skeleton";
import { requestAppleIdToken } from "./apple-sign-in";

// Loads the Google SDK only when this page renders.
const GoogleSignInButton = dynamic(
  () =>
    import("./google-sign-in-button").then((m) => ({
      default: m.GoogleSignInButton,
    })),
  {
    ssr: false,
    loading: () => <Skeleton className="h-13 w-full rounded-lg" />,
  }
);

const APPLE_CLIENT_ID = process.env.NEXT_PUBLIC_APPLE_CLIENT_ID;

/** sessionStorage key for the `?next=` target, read after sign-in. */
export const NEXT_STORAGE_KEY = "nidlo:auth:next";

const SOCIAL_FAILED = "Sign-in didn't complete. Try again or use email.";

/** The sign-in page: Google, Apple or an email code. */
export function SignInOptions() {
  return (
    <Suspense fallback={null}>
      <SignInOptionsContent />
    </Suspense>
  );
}

function SignInOptionsContent() {
  const { isGuest, isLoading } = useGuestGuard();
  const router = useRouter();
  const searchParams = useSearchParams();
  const setUser = useAuthStore((s) => s.setUser);
  const [socialLogin, { loading: socialLoading }] =
    useMutation<SocialLoginData>(SOCIAL_LOGIN);
  const [appleLoading, setAppleLoading] = useState(false);
  const { data: options } = useQuery<AuthOptionsData>(AUTH_OPTIONS, {
    fetchPolicy: "cache-first",
  });

  useEffect(() => {
    const next = searchParams?.get("next");
    if (next) {
      sessionStorage.setItem(NEXT_STORAGE_KEY, next);
    }
  }, [searchParams]);

  const handleSocialLogin = useCallback(
    async (provider: "google" | "apple", token: string) => {
      try {
        const { data } = await socialLogin({ variables: { provider, token } });
        if (!data?.socialLogin) {
          toast.error(SOCIAL_FAILED);
          return;
        }

        const { user, isNew, claimedOrdersCount, claimedMeasurementsCount } =
          data.socialLogin;
        setUser(meToAuthUser(user));
        void refreshAuthUser().catch(() => undefined);
        useTourStore.getState().hydrate(filterTourProgress(user.tourProgress));

        toast.success("Signed in successfully!");
        const claimedCopy = buildClaimedToast(
          claimedOrdersCount,
          claimedMeasurementsCount
        );
        if (claimedCopy) {
          toast.success(claimedCopy);
        }

        const rawNext = sessionStorage.getItem(NEXT_STORAGE_KEY);
        sessionStorage.removeItem(NEXT_STORAGE_KEY);
        router.push(
          isNew || !user.isOnboarded ? "/auth/role" : safeNext(rawNext)
        );
      } catch (error) {
        toast.error(serverErrorMessage(error, SOCIAL_FAILED));
      }
    },
    [socialLogin, setUser, router]
  );

  const handleApple = useCallback(async () => {
    setAppleLoading(true);
    try {
      const idToken = await requestAppleIdToken(APPLE_CLIENT_ID);
      if (idToken) {
        await handleSocialLogin("apple", idToken);
      }
    } catch (error) {
      toast.error(
        error instanceof Error && error.message === "apple_not_configured"
          ? "Apple sign-in isn't available right now. Use email instead."
          : SOCIAL_FAILED
      );
    } finally {
      setAppleLoading(false);
    }
  }, [handleSocialLogin]);

  const heading = (
    <header className="mb-7">
      <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
        Welcome to Nidlo.
      </h1>
      <p className="text-muted-foreground text-p1 mt-1.5">
        Sign in or create your account. No password to remember.
      </p>
    </header>
  );

  if (isLoading || !isGuest) {
    return (
      <GlassCard variant="solid" className="p-8">
        {heading}
        <Skeleton className="h-13 w-full rounded-lg" />
        <Skeleton className="mt-2.5 h-13 w-full rounded-lg" />
        <Skeleton className="my-7 h-px w-full" />
        <Skeleton className="h-13 w-full rounded-lg" />
      </GlassCard>
    );
  }

  const busy = socialLoading || appleLoading;

  return (
    <GlassCard variant="solid" className="p-8">
      {heading}

      <div className="grid gap-2.5">
        <GoogleSignInButton
          disabled={busy}
          loading={socialLoading && !appleLoading}
          onToken={(token) => handleSocialLogin("google", token)}
        />
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={busy}
          loading={appleLoading}
          loadingLabel="Signing in..."
          onClick={handleApple}
        >
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden
          >
            <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
          </svg>
          Continue with Apple
        </Button>
      </div>

      <ThreadDivider tone="copper" label="OR" className="my-7" />

      <Button asChild size="lg" className="w-full" disabled={busy}>
        <Link href="/auth/email">
          <Mail className="size-4" aria-hidden />
          Continue with email
        </Link>
      </Button>

      {options?.authOptions.legacyPhoneLogin && (
        <p className="text-muted-foreground text-p2 mt-6 text-center">
          Signed up with a phone number?{" "}
          <Button
            asChild
            variant="link"
            className="text-p2 h-auto min-h-11 px-1"
          >
            <Link href="/auth/phone">Sign in with your phone</Link>
          </Button>
        </p>
      )}

      <p className="text-muted-foreground text-p2 mt-7 text-center">
        By continuing you agree to our{" "}
        <Link
          href="/terms"
          className="text-foreground/80 focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          Terms
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="text-foreground/80 focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          Privacy
        </Link>
        .
      </p>
    </GlassCard>
  );
}
