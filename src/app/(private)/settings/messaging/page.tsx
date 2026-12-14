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
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to settings
          </Link>
          <header className="mt-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Account
            </p>
            <h1 className="text-display mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
              Phone &amp; messaging apps
            </h1>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">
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
