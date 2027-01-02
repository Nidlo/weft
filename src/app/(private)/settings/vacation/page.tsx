"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { AppShell } from "@/components/layout/app-shell";
import { VacationCard } from "@/components/settings/vacation-card";

export default function VacationPage() {
  const router = useRouter();
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("vacation_mode");
  const allowed = isReady && enabled && !!user?.isDesigner;

  useEffect(() => {
    if (isReady && user && !allowed) {
      router.replace("/settings");
    }
  }, [isReady, user, allowed, router]);

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-6">
        <div>
          <Link
            href="/settings"
            className="text-muted-foreground hover:text-foreground text-p1 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to settings
          </Link>
          <h1 className="text-display text-h1 mt-4 leading-tight font-semibold tracking-tight">
            Vacation mode
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            New orders pause and clients see when you&apos;re back. Orders open
            again by themselves on your return date. If you own an atelier, it
            pauses too.
          </p>
        </div>
        {allowed && <VacationCard />}
      </div>
    </AppShell>
  );
}
