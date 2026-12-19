"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { NidloMark } from "@/components/brand/nidlo-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useAuthStore } from "@/lib/stores/auth";

// Decorative only + motion-heavy (marquee). Lazy + ssr:false keeps the
// motion/react module off the /auth critical-path bundle (PERF-04); the
// panel is hidden under lg anyway and the card carries the page.
const AuthLookbook = dynamic(
  () =>
    import("@/components/shared/auth-lookbook").then((m) => ({
      default: m.AuthLookbook,
    })),
  { ssr: false, loading: () => null }
);

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const _hasHydrated = useAuthStore((s) => s._hasHydrated);

  useEffect(() => {
    if (!_hasHydrated || isLoading) return;

    if (isAuthenticated) {
      if (
        pathname === "/auth" ||
        pathname === "/auth/phone" ||
        pathname === "/auth/email" ||
        pathname === "/auth/verify"
      ) {
        router.replace(user?.isOnboarded ? "/dashboard" : "/auth/role");
        return;
      }

      if (pathname === "/auth/role" && user?.isOnboarded) {
        router.replace("/dashboard");
        return;
      }
    } else {
      if (pathname === "/auth/role") {
        router.replace("/auth");
        return;
      }
    }
  }, [_hasHydrated, isAuthenticated, isLoading, user, pathname, router]);

  return (
    <div className="bg-thread-mesh relative flex min-h-dvh flex-col overflow-hidden">
      {/* Top-bar - back link + theme toggle. No sticky header on auth pages
          to keep the focus on the form. */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
        <Link
          href="/"
          className="text-muted-foreground hover:bg-background/60 hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p1 inline-flex min-h-11 items-center gap-2 rounded-full px-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          aria-label="Back to home"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <span>Home</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-8 px-4 py-8 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:gap-16 lg:px-12 lg:py-16">
        {/* CSS slide-only entrance (no opacity fade, no motion/react): the
            card holds the page heading, which is the LCP element, so it must
            paint at full opacity immediately. */}
        <div className="anim-slide-up mx-auto w-full max-w-md lg:mx-0">
          <div className="mb-8 flex flex-col items-center text-center lg:items-start lg:text-left">
            <NidloMark variant="wordmark" size={36} />
            <p className="text-muted-foreground text-p2 mt-3 font-semibold tracking-[0.18em] uppercase">
              Where every stitch begins
            </p>
          </div>

          {children}
        </div>

        <div
          data-testid="auth-lookbook-panel"
          className="border-border bg-card/40 hidden h-[min(100dvh-10rem,720px)] gap-4 overflow-hidden rounded-xl border p-4 shadow-[var(--shadow-1)] lg:flex"
          aria-hidden
        >
          <div
            className="anim-fade-slide min-w-0 flex-1"
            style={{ "--fs-x": "24px" } as React.CSSProperties}
          >
            <AuthLookbook direction="up" duration={70} />
          </div>
          <div
            className="anim-fade-slide min-w-0 flex-1"
            style={
              {
                "--fs-x": "24px",
                animationDelay: "0.1s",
              } as React.CSSProperties
            }
          >
            <AuthLookbook direction="down" duration={80} />
          </div>
        </div>
      </div>

      {/* Hairline accent at the bottom - subtle copper glow */}
      <div
        className="via-copper/40 pointer-events-none h-px w-full bg-gradient-to-r from-transparent to-transparent"
        aria-hidden
      />
    </div>
  );
}
