import { Suspense } from "react";

import { HeroCta } from "@/components/shared/hero-cta";
import { HomeLookbook } from "@/components/shared/home-lookbook";
import { cn } from "@/lib/utils";

/**
 * Home hero. Server-rendered: the headline is the LCP element, so the copy
 * column must be in the initial HTML (paints immediately, no layout shift).
 * Only the decorative lookbook column is client-only (see HomeLookbook) -
 * keeping its `ssr:false` import out of this component is what stops the
 * whole hero from bailing to client-side rendering.
 *
 * Copy is global: the platform is for designers and clients anywhere, with
 * Ghana as the launch market rather than the only market. Layout splits at
 * lg: copy on the left, a slow lookbook marquee on the right (hidden on
 * small screens so mobile loads stay fast).
 */
export function HomeHero() {
  return (
    <section
      className={cn(
        "relative overflow-hidden",
        "bg-thread-mesh",
        "px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20"
      )}
    >
      <div
        className="via-copper/40 pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent"
        aria-hidden
      />

      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        {/* CSS slide-only entrance (no opacity fade, no motion/react): the
            headline is the LCP element, so it must paint at full opacity
            immediately. `anim-slide-up` animates transform only (PERF-01). */}
        <div className="anim-slide-up flex max-w-2xl flex-col items-start">
          <span className="border-border bg-background/60 text-foreground/80 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.18em] uppercase backdrop-blur">
            Nidlo
          </span>

          <h1 className="text-display mt-5 text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Clothes made the way you want them.
          </h1>

          <p className="text-muted-foreground mt-5 max-w-xl text-base leading-relaxed text-pretty sm:text-lg">
            Nidlo connects you with custom fashion designers, tailors, and
            seamstresses. Find one near you to visit in person, or work with one
            anywhere through your phone. Measurements, fittings, progress
            updates, and payment all happen in one place.
          </p>

          <HeroCta />
        </div>

        {/* Suspense contains the lookbook's ssr:false bail to THIS boundary
            so it can't knock the hero copy (above) out of the server render. */}
        <Suspense fallback={null}>
          <HomeLookbook />
        </Suspense>
      </div>

      <div
        className="via-copper/40 pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent"
        aria-hidden
      />
    </section>
  );
}
