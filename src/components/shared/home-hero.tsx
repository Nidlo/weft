import { HeroCta } from "@/components/shared/hero-cta";
import { HeroPattern } from "@/components/shared/hero-pattern";
import { cn } from "@/lib/utils";

/**
 * Home hero. Server-rendered: the headline is the LCP element, so it paints
 * at full opacity from the first byte (the entrance moves it, never fades
 * it). The design system shape pattern sits beside the copy on large
 * screens and as a short strip above the CTAs on small ones; both are CSS
 * only, so the hero ships no script of its own.
 *
 * Copy is global: the platform is for designers and clients anywhere, with
 * Ghana as the launch market rather than the only market.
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

      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.3fr_1fr]">
        <div className="anim-slide-up flex flex-col items-start">
          <span className="border-border bg-background/60 text-foreground/80 text-p2 rounded-full border px-3 py-1 font-semibold tracking-[0.18em] uppercase backdrop-blur">
            Nidlo
          </span>

          <h1 className="text-h0 mt-5 text-[clamp(48px,12vw,128px)] text-balance uppercase lg:text-[clamp(64px,7vw,128px)]">
            Clothes made the way you want them.
          </h1>

          <p className="text-p3 sm:text-h4 text-muted-foreground mt-6 max-w-xl leading-relaxed text-pretty sm:leading-relaxed">
            Nidlo connects you with custom fashion designers, tailors, and
            seamstresses. Find one near you to visit in person, or work with one
            anywhere through your phone. Measurements, fittings, progress
            updates, and payment all happen in one place.
          </p>

          <HeroPattern compact className="mt-8 w-full max-w-xs lg:hidden" />

          <HeroCta />
        </div>

        <div className="hidden justify-end lg:flex">
          <HeroPattern />
        </div>
      </div>

      <div
        className="via-copper/40 pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent"
        aria-hidden
      />
    </section>
  );
}
