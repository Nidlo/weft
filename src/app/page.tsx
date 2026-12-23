import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Facebook,
  Instagram,
  LifeBuoy,
  Scissors,
  ShoppingBag,
  Twitter,
  type LucideIcon,
} from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { HomeHero } from "@/components/shared/home-hero";
import { HomeDiscovery } from "@/components/shared/home-discovery";
import { HowItWorks } from "@/components/shared/how-it-works";
import { GlassCard } from "@/components/ui/glass-card";
import { Section } from "@/components/ui/section";
import { TourAutoFire } from "@/lib/tour/auto-fire";

const HOME_DESCRIPTION =
  "Custom-made clothing, made simple. Discover trusted seamstresses, tailors and fashion designers, share your measurements, and follow your garment from sketch to delivery.";

export const metadata: Metadata = {
  // The root layout's title template renders this as plain
  // "Nidlo. Where every stitch begins" instead of the templated form.
  title: {
    absolute: "Nidlo. Where every stitch begins",
  },
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    title: "Nidlo. Where every stitch begins",
    description: HOME_DESCRIPTION,
    url: "/",
    siteName: "Nidlo",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nidlo. Where every stitch begins",
    description: HOME_DESCRIPTION,
  },
};

interface SocialLink {
  icon: LucideIcon;
  label: string;
  href: string;
}

// Real handles fill these in once accounts are live. Empty strings hide the
// link from the UI (see `SOCIALS.filter(...)` below).
const SOCIALS: SocialLink[] = [
  { icon: Instagram, label: "Instagram", href: "https://instagram.com/nidlo" },
  { icon: Twitter, label: "X", href: "https://x.com/nidlo" },
  { icon: Facebook, label: "Facebook", href: "https://facebook.com/nidlo" },
];

export default function Home() {
  return (
    <AppShell bare>
      <TourAutoFire tour="home" />
      <HomeHero />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <HomeDiscovery />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <HowItWorks />
      </div>

      <AboutSection />
      <ContactSection />
      <LegalFooter />
    </AppShell>
  );
}

function AboutSection() {
  return (
    <div id="about" className="mx-auto max-w-7xl px-4 sm:px-6">
      <Section
        density="loose"
        eyebrow="About"
        title="Built for designers and the people who wear them."
        description="The team is based in Ghana, where we started. The platform is open to designers and clients anywhere. Bring your craft, bring your wardrobe."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <GlassCard variant="solid" className="p-6">
            <span className="bg-secondary text-foreground ring-border flex size-10 items-center justify-center rounded-xl ring-1">
              <Scissors className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-display text-h3 mt-4">For designers</h3>
            <p className="text-p1 text-muted-foreground mt-2 leading-relaxed">
              A portfolio, an order pipeline, and instant payouts straight to
              your MoMo. Grow beyond word-of-mouth and walk-in traffic without
              giving up control of your craft.
            </p>
          </GlassCard>

          <GlassCard variant="solid" className="p-6">
            <span className="bg-secondary text-foreground ring-border flex size-10 items-center justify-center rounded-xl ring-1">
              <ShoppingBag className="h-4 w-4" aria-hidden />
            </span>
            <h3 className="text-display text-h3 mt-4">For clients</h3>
            <p className="text-p1 text-muted-foreground mt-2 leading-relaxed">
              Find a designer near you or anywhere in the world. Send a brief,
              share measurements, see progress as it happens, and pay at each
              stage instead of all upfront.
            </p>
          </GlassCard>
        </div>
      </Section>
    </div>
  );
}

function ContactSection() {
  const visibleSocials = SOCIALS.filter((s) => s.href.trim().length > 0);

  return (
    <div
      id="contact"
      data-tour-id="home.contact"
      className="mx-auto max-w-7xl px-4 sm:px-6"
    >
      <Section
        density="loose"
        eyebrow="Contact"
        title="Get in touch."
        description="Questions about an order, your account, or anything else on the platform? Reach out and we'll get back within one or two business days."
      >
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <a
            href="mailto:snad.dev@gmail.com"
            className="group border-border bg-card hover:border-foreground/30 focus-visible:ring-ring focus-visible:ring-offset-background flex items-center gap-4 rounded-xl border p-5 shadow-[var(--shadow-1)] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <span className="bg-secondary text-foreground ring-border flex size-10 items-center justify-center rounded-xl ring-1">
              <LifeBuoy className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-p1 font-semibold">Support</p>
              <p className="text-p2 text-muted-foreground truncate">
                snad.dev@gmail.com
              </p>
            </div>
            <ArrowUpRight
              className="text-muted-foreground group-hover:text-copper h-4 w-4 shrink-0 transition-colors"
              aria-hidden
            />
          </a>

          {visibleSocials.length > 0 && (
            <div className="flex items-center gap-2 md:gap-3">
              {visibleSocials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="border-border bg-card text-foreground hover:border-foreground/30 hover:bg-foreground hover:text-background focus-visible:ring-ring focus-visible:ring-offset-background flex size-11 items-center justify-center rounded-xl border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}

function LegalFooter() {
  return (
    <footer className="border-border/60 mt-12 border-t">
      <div className="text-muted-foreground text-p1 mx-auto flex max-w-7xl flex-col items-start gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>&copy; {new Date().getFullYear()} Nidlo</p>
        <nav className="flex flex-wrap gap-x-6 gap-y-1">
          <Link
            href="/terms"
            className="hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-2"
          >
            Terms
          </Link>
          <Link
            href="/privacy"
            className="hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-2"
          >
            Privacy
          </Link>
          <a
            href="#contact"
            className="hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-2"
          >
            Contact
          </a>
        </nav>
        <p className="text-p4 tracking-[0.16em] uppercase">
          Where every stitch begins
        </p>
      </div>
    </footer>
  );
}
