"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { ATELIER_ACTIVITY } from "@/lib/graphql/queries/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { describeActivity } from "@/lib/atelier-activity";
import type { GqlAtelierActivity } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AtelierActivityPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const rolesOn = useFeature("atelier_roles");
  const { data, error } = useQuery<{ atelierActivity: GqlAtelierActivity[] }>(
    ATELIER_ACTIVITY,
    { variables: { atelierId: id }, skip: !isReady || !enabled || !rolesOn }
  );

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
            Activity
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            Who changed roles and access, newest first.
          </p>
        </div>

        {error ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            {serverErrorMessage(error, "Couldn't load the activity.")}
          </GlassCard>
        ) : !data ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : data.atelierActivity.length === 0 ? (
          <GlassCard variant="solid" className="text-muted-foreground p-6">
            No access changes yet
          </GlassCard>
        ) : (
          <GlassCard variant="solid" className="p-2">
            <ul className="divide-border divide-y">
              {data.atelierActivity.map((entry) => (
                <li key={entry.id} className="px-4 py-3">
                  <p className="text-p2">
                    {describeActivity(entry)}
                    {entry.orderId && (
                      <>
                        {" "}
                        <Link
                          href={`/orders/${entry.orderId}`}
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          Open order
                        </Link>
                      </>
                    )}
                  </p>
                  <time
                    dateTime={entry.createdAt}
                    className="text-muted-foreground text-p3"
                  >
                    {formatDistanceToNow(new Date(entry.createdAt), {
                      addSuffix: true,
                    })}
                  </time>
                </li>
              ))}
            </ul>
          </GlassCard>
        )}
      </div>
    </AppShell>
  );
}
