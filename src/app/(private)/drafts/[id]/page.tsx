"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useBlueprintDraft } from "@/lib/hooks/use-blueprint-drafts";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RevisionTimeline } from "@/components/draft/revision-timeline";
import { DraftActions } from "@/components/draft/draft-actions";
import { ResumeOrderPanel } from "@/components/draft/resume-order-panel";
import { getDraftStatusConfig, partyForViewer } from "@/lib/utils/draft";
import { formatPesewas } from "@/lib/utils/order";

export default function DraftDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const { draft, loading, refetch } = useBlueprintDraft(id);
  const router = useRouter();

  if (!isReady || !user || (loading && !draft)) {
    return (
      <AppShell>
        <div className="space-y-6">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (!draft) {
    return (
      <AppShell>
        <div className="border-border rounded-xl border border-dashed px-4 py-12 text-center">
          <p className="text-muted-foreground text-p1">
            This draft does not exist or you do not have access to it.
          </p>
          <Button
            variant="outline"
            size="lg"
            className="mt-4"
            onClick={() => router.push("/drafts")}
          >
            Back to drafts
          </Button>
        </div>
      </AppShell>
    );
  }

  const viewerParty = partyForViewer(draft, user.id);
  const statusConfig = getDraftStatusConfig(draft.status);
  const garment = draft.blueprint?.garment_type ?? "Garment";

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground mb-2 -ml-3 after:absolute after:-inset-1.5"
              onClick={() => router.push("/drafts")}
            >
              <ArrowLeft aria-hidden />
              Drafts
            </Button>
            <h1 className="text-display text-h1 capitalize">
              {garment.replace(/_/g, " ")} draft
            </h1>
            {draft.budgetMax != null && (
              <p className="text-muted-foreground text-p1 mt-1">
                Budget up to {formatPesewas(draft.budgetMax)}
              </p>
            )}
          </div>
          <Badge variant={statusConfig.tone}>{statusConfig.label}</Badge>
        </header>

        {draft.pausedFromOrderId && <ResumeOrderPanel draft={draft} />}

        <GlassCard className="rounded-xl p-5">
          <h2 className="text-p1 mb-4 font-semibold">History</h2>
          <RevisionTimeline revisions={draft.revisions ?? []} />
        </GlassCard>

        {/* The standard accept / convert / withdraw / decline actions only
            apply to a normal draft. A paused-from-order draft uses
            ResumeOrderPanel above instead; showing both would be confusing
            because "convert" on a paused draft creates a duplicate order. */}
        {!draft.pausedFromOrderId && (
          <DraftActions
            draft={draft}
            viewerParty={viewerParty}
            onReviseClick={() =>
              router.push(`/blueprint?reviseDraft=${draft.id}`)
            }
            onChanged={() => {
              void refetch();
            }}
          />
        )}
      </div>
    </AppShell>
  );
}
