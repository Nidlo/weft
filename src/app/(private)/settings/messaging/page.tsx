"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneVerifyOptions } from "@/components/messaging/phone-verify-options";

export default function MessagingSettingsPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg space-y-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-7">
        <div>
          <Link
            href="/settings"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p1 inline-flex items-center gap-1.5 rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to settings
          </Link>
          <header className="mt-4">
            <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
              Account
            </p>
            <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
              Phone &amp; messaging apps
            </h1>
            <p className="text-muted-foreground text-p3 mt-2">
              Verify your phone for free through Telegram or WhatsApp, and get
              order updates where you chat.
            </p>
          </header>
        </div>

        <GlassCard variant="solid" className="p-5">
          <PhoneVerifyOptions />
        </GlassCard>
      </div>
    </AppShell>
  );
}
