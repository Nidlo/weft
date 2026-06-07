"use client";

import dynamic from "next/dynamic";

// Lazy + ssr:false: the marquee is heavy (motion) and desktop-only. Keeping
// the `ssr:false` dynamic import ISOLATED in this leaf client component is
// deliberate - if it lived in HomeHero, the ssr:false bail would knock the
// whole hero (the LCP element) out of the server render, delaying LCP/FCP
// and causing a large layout shift when it pops in. Here only this hidden
// decorative column is client-only; the hero copy stays server-rendered.
const AuthLookbook = dynamic(
  () =>
    import("@/components/shared/auth-lookbook").then((m) => ({
      default: m.AuthLookbook,
    })),
  { ssr: false, loading: () => null }
);

/**
 * Decorative lookbook marquee column for the home hero. Hidden under lg
 * (the copy carries the page on mobile).
 */
export function HomeLookbook() {
  return (
    <div className="relative hidden h-[460px] lg:block">
      <AuthLookbook direction="up" />
      <div
        className="from-background to-background pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent"
        aria-hidden
      />
    </div>
  );
}
