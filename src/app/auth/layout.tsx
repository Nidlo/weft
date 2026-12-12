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
// columns are hidden under lg anyway and the card carries the page.
const AuthLookbook = dynamic(
  () =>
    import("@/components/shared/auth-lookbook").then((m) => ({
      default: m.AuthLookbook,
    })),
  { ssr: false, loading: () => null }
);
const AuthTagMarquee = dynamic(
  () =>
    import("@/components/shared/auth-lookbook").then((m) => ({
      default: m.AuthTagMarquee,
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
          className="text-muted-foreground hover:bg-background/60 hover:text-foreground inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition-colors"
          aria-label="Back to home"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>Home</span>
        </Link>
        <ThemeToggle size="icon-sm" />
      </div>

      {/* Main grid: lookbook column · auth card · lookbook column.
          The columns are decorative - they hide on smaller viewports and
          are replaced by a horizontal tag marquee underneath the card. */}
      <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:py-10">
        {/* LEFT lookbook - scrolls up. Hidden under lg. */}
        <div className="hidden h-[min(100vh-7rem,720px)] items-stretch lg:flex">
          <div
            className="anim-fade-slide w-full max-w-[16rem] xl:max-w-[18rem]"
            style={{ "--fs-x": "-24px" } as React.CSSProperties}
          >
            <AuthLookbook direction="up" duration={70} />
          </div>
        </div>

        {/* CENTER - the actual auth card. CSS slide-only entrance (no opacity
            fade, no motion/react): the card holds the page heading, which is
            the LCP element, so it must paint at full opacity immediately. */}
        <div className="anim-slide-up mx-auto w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <NidloMark variant="wordmark" size={36} />
            <p className="text-muted-foreground mt-3 text-[11px] font-semibold tracking-[0.18em] uppercase">
              Where every stitch begins
            </p>
          </div>

          {children}
        </div>

        {/* RIGHT lookbook - scrolls down. Hidden under lg. */}
        <div className="hidden h-[min(100vh-7rem,720px)] items-stretch justify-end lg:flex">
          <div
            className="anim-fade-slide w-full max-w-[16rem] xl:max-w-[18rem]"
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

      {/* Mobile / tablet companion - horizontal craft-tag marquee fills in
          for the missing vertical lookbooks under lg. */}
      <div className="relative z-10 pb-6 lg:hidden">
        <AuthTagMarquee />
      </div>

      {/* Hairline accent at the bottom - subtle copper glow */}
      <div
        className="via-copper/40 pointer-events-none h-px w-full bg-gradient-to-r from-transparent to-transparent"
        aria-hidden
      />
    </div>
  );
}
