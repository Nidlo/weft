"use client";

import dynamic from "next/dynamic";

import { Header } from "./header";
import { MobileNav } from "./mobile-nav";
import { useAuthStore } from "@/lib/stores/auth";
import { cn } from "@/lib/utils";

// Both dialogs only do anything AFTER hydration + auth (their internal
// guards already skip the GraphQL query otherwise). Lazy-loading them
// keeps their Apollo queries, modal UI, and the Radix Dialog tree out of
// the initial bundle so cold loads on guest routes don't pay for them.
// `loading: () => null` because they're visually empty until their
// conditions fire.
const TermsReacceptDialog = dynamic(
  () =>
    import("@/components/legal/terms-reaccept-dialog").then((m) => ({
      default: m.TermsReacceptDialog,
    })),
  { ssr: false, loading: () => null }
);
const PendingReviewsDialog = dynamic(
  () =>
    import("@/components/reviews/pending-reviews-dialog").then((m) => ({
      default: m.PendingReviewsDialog,
    })),
  { ssr: false, loading: () => null }
);

interface AppShellProps {
  children: React.ReactNode;
  /**
   * `bare` mode skips the `max-w-7xl px-4 py-4` constraint on `<main>`,
   * letting the page render full-bleed sections (hero, gallery, etc.).
   * The page is then responsible for its own internal padding.
   */
  bare?: boolean;
}

export function AppShell({ children, bare = false }: AppShellProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);

  const showMobileNav = hasHydrated && isAuthenticated;

  return (
    <div className="relative min-h-dvh">
      <Header />
      <main
        className={cn(
          bare ? "" : "mx-auto max-w-7xl px-4 py-4 sm:px-6",
          showMobileNav && (bare ? "pb-20 md:pb-0" : "pb-20 md:pb-4")
        )}
      >
        {children}
      </main>
      {showMobileNav && <MobileNav />}
      {showMobileNav && <TermsReacceptDialog />}
      {showMobileNav && <PendingReviewsDialog />}
    </div>
  );
}
