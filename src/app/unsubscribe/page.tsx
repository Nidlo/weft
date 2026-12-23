import type { Metadata } from "next";
import Link from "next/link";
import { BellOff, Settings } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

export const metadata: Metadata = {
  title: "Unsubscribe",
  description: "Manage your Nidlo email preferences.",
  robots: { index: false, follow: false },
};

interface UnsubscribePageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function UnsubscribePage({
  searchParams,
}: UnsubscribePageProps) {
  const params = await searchParams;
  const tokenRaw = params.token;
  const token = Array.isArray(tokenRaw) ? tokenRaw[0] : tokenRaw;
  const hasToken = Boolean(token && token.trim());

  return (
    <main className="bg-thread-mesh relative flex min-h-[80vh] flex-col items-center justify-center px-4 py-16">
      <GlassCard
        variant="solid"
        className="relative w-full max-w-md overflow-hidden p-8 text-center sm:p-10"
      >
        <div
          className="via-copper/40 pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent"
          aria-hidden
        />
        <div className="bg-copper/15 text-copper-soft ring-copper/30 mx-auto flex size-16 items-center justify-center rounded-2xl ring-1">
          <BellOff className="h-7 w-7" aria-hidden />
        </div>
        <p className="text-copper text-p2 mt-6 font-semibold tracking-[0.18em] uppercase">
          Email preferences
        </p>
        {hasToken ? (
          <>
            <h1 className="text-display text-h2 mt-2 font-semibold tracking-tight">
              You&apos;re unsubscribing
            </h1>
            <p className="text-muted-foreground text-p3 mt-3">
              We&apos;ve received your request. While we finish the one-click
              flow, sign in to fine-tune which emails you receive - including
              the option to turn them all off.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-display text-h2 mt-2 font-semibold tracking-tight">
              Manage email preferences
            </h1>
            <p className="text-muted-foreground text-p3 mt-3">
              We didn&apos;t find an unsubscribe token in this link. Sign in and
              adjust which emails you receive from Nidlo on the preferences
              page.
            </p>
          </>
        )}
        <Button asChild size="lg" className="mt-8 w-full gap-2">
          <Link href="/notifications/preferences">
            <Settings className="h-4 w-4" aria-hidden />
            Manage all preferences
          </Link>
        </Button>
        <Button asChild variant="link" className="mt-3 min-h-11">
          <Link href="/">Back to Nidlo</Link>
        </Button>
      </GlassCard>
    </main>
  );
}
