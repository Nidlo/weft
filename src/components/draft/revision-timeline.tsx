"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatPesewas } from "@/lib/utils/order";
import type { GqlBlueprintDraftRevision } from "@/types/graphql";

interface RevisionTimelineProps {
  revisions: GqlBlueprintDraftRevision[];
}

/**
 * The back-and-forth history, oldest first (the API already orders by
 * created_at). Each entry shows who authored it, their side, the message,
 * and the budget snapshot at that point so both parties can see how the
 * proposal moved.
 */
export function RevisionTimeline({ revisions }: RevisionTimelineProps) {
  if (revisions.length === 0) {
    return <p className="text-muted-foreground text-p1">No revisions yet.</p>;
  }

  return (
    <ol>
      {revisions.map((rev, i) => {
        const isLatest = i === revisions.length - 1;
        return (
          <li key={rev.id} className="flex gap-3">
            <div className="flex flex-col items-center pt-1.5">
              <span
                data-latest={isLatest || undefined}
                className={cn(
                  "ring-background size-3 shrink-0 rounded-full ring-2",
                  isLatest ? "bg-copper" : "bg-foreground"
                )}
                aria-hidden
              />
              {!isLatest && <span className="bg-border w-px flex-1" />}
            </div>
            <div className={cn("min-w-0 flex-1", !isLatest && "pb-6")}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-p1 font-medium">
                  {rev.author?.fullName ?? "Unknown"}
                </p>
                <Badge variant="neutral" bordered className="capitalize">
                  {rev.authorRole}
                </Badge>
              </div>
              <p className="text-muted-foreground text-p2 mt-1">
                Revision {i + 1}
                {rev.budgetMax != null && (
                  <> · budget up to {formatPesewas(rev.budgetMax)}</>
                )}
              </p>
              {rev.message && (
                <p className="text-p1 mt-2 whitespace-pre-line">
                  {rev.message}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
