"use client";

import Link from "next/link";
import { ArrowRight, Clock, PauseCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { formatPesewas } from "@/lib/utils/order";
import { getDraftStatusConfig } from "@/lib/utils/draft";
import type { GqlBlueprintDraft, DraftParty } from "@/types/graphql";

interface DraftCardProps {
  draft: GqlBlueprintDraft;
  viewAs: DraftParty;
}

export function DraftCard({ draft, viewAs }: DraftCardProps) {
  const statusConfig = getDraftStatusConfig(draft.status);
  const other = viewAs === "client" ? draft.designer : draft.client;
  const otherName = other?.fullName ?? "Unknown";
  const garmentType = draft.blueprint?.garment_type ?? "Garment";
  const isYourTurn =
    ["draft", "shared", "revised"].includes(draft.status) &&
    draft.currentTurn === viewAs;
  const isPausedFromOrder = draft.pausedFromOrderId !== null;

  return (
    <Link
      href={`/drafts/${draft.id}`}
      className="group focus-visible:ring-ring focus-visible:ring-offset-background block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <GlassCard className="rounded-xl p-5 transition-shadow group-hover:shadow-(--shadow-2)">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-p2 text-muted-foreground">
              with {otherName}
              {draft.initiatorRole === "designer" ? " (designer pitch)" : ""}
            </p>
            <p className="text-p1 truncate font-medium capitalize">
              {garmentType.replace(/_/g, " ")}
            </p>
            {draft.budgetMax != null && (
              <p className="text-p2 text-muted-foreground">
                Budget up to {formatPesewas(draft.budgetMax)}
              </p>
            )}
            {isPausedFromOrder && (
              <Badge variant="warning">
                <PauseCircle aria-hidden />
                Paused from order
              </Badge>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={statusConfig.tone}>{statusConfig.label}</Badge>
            {isYourTurn && (
              <span className="text-p2 text-copper inline-flex items-center gap-1 font-medium">
                <Clock className="size-3" aria-hidden /> Your move
                <ArrowRight className="size-3" aria-hidden />
              </span>
            )}
          </div>
        </div>
      </GlassCard>
    </Link>
  );
}
