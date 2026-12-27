"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { AppShell } from "@/components/layout/app-shell";
import { StageTemplateManager } from "@/components/stage-template/stage-template-manager";

export default function StageTemplatesPage() {
  const router = useRouter();
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("team_production");

  useEffect(() => {
    if (isReady && user && (!enabled || !user.isDesigner)) {
      router.replace("/settings");
    }
  }, [isReady, user, enabled, router]);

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
            Stage templates
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            The stages your orders move through. Orders you accept use the
            default; orders already running keep their stages.
          </p>
        </div>
        <StageTemplateManager
          canEdit
          skip={!isReady || !enabled || !user?.isDesigner}
        />
      </div>
    </AppShell>
  );
}
