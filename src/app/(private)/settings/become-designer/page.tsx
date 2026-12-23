"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { AppShell } from "@/components/layout/app-shell";
import { DesignerInviteForm } from "@/components/profile/designer-invite-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function BecomeDesignerPage() {
  const router = useRouter();
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("account_switcher");
  const allowed = isReady && !!user && enabled && !user.isDesigner;

  useEffect(() => {
    if (isReady && user && !allowed) {
      router.replace("/settings");
    }
  }, [isReady, user, allowed, router]);

  return (
    <AppShell>
      <div className="mx-auto max-w-lg">
        {allowed ? (
          <DesignerInviteForm onBack={() => router.push("/settings")} />
        ) : (
          <Skeleton className="h-72 w-full rounded-2xl" />
        )}
      </div>
    </AppShell>
  );
}
