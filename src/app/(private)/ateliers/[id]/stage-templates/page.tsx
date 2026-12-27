"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { ATELIER } from "@/lib/graphql/queries/atelier";
import type { GqlAtelier } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { StageTemplateManager } from "@/components/stage-template/stage-template-manager";

export default function AtelierStageTemplatesPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const ateliersOn = useFeature("ateliers");
  const teamProductionOn = useFeature("team_production");
  const enabled = ateliersOn && teamProductionOn;
  const { data } = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id },
    skip: !isReady || !enabled,
  });
  const atelier = data?.atelier;
  const canEdit =
    !!atelier &&
    (atelier.isOwner ||
      (atelier.viewerPermissions ?? []).includes("manage_templates"));

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-6">
        <div>
          <Link
            href={`/ateliers/${id}`}
            className="text-muted-foreground hover:text-foreground text-p1 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to atelier
          </Link>
          <h1 className="text-display text-h1 mt-4 leading-tight font-semibold tracking-tight">
            Stage templates
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            The stages the atelier&apos;s orders move through. Orders accepted
            from now on use the default.
          </p>
        </div>
        <StageTemplateManager
          atelierId={id}
          canEdit={canEdit}
          skip={!isReady || !enabled}
        />
      </div>
    </AppShell>
  );
}
