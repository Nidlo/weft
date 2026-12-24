"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { useAuthStore } from "@/lib/stores/auth";
import { ATELIER_INVITE } from "@/lib/graphql/queries/atelier";
import { ACCEPT_ATELIER_INVITE } from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { switchContextAndReload } from "@/lib/context-switch";
import type { GqlAtelierInvitePreview } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

const INVALID_INVITE = "This invite is no longer valid";

export default function JoinAtelierPage() {
  const { token } = useParams<{ token: string }>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const { data, loading, error } = useQuery<{
    atelierInvite: GqlAtelierInvitePreview | null;
  }>(ATELIER_INVITE, { variables: { token } });
  const [accept] = useMutation<{
    acceptAtelierInvite: { id: string; name: string };
  }>(ACCEPT_ATELIER_INVITE);
  const [joining, setJoining] = useState(false);

  const invite = data?.atelierInvite ?? null;

  const join = async () => {
    setJoining(true);
    try {
      const { data: joined } = await accept({ variables: { token } });
      const atelierId = joined?.acceptAtelierInvite.id;
      if (!atelierId) throw new Error(INVALID_INVITE);
      toast.success(`You joined ${joined.acceptAtelierInvite.name}`);
      const destination = `/ateliers/${atelierId}`;
      await switchContextAndReload(
        "organization",
        atelierId,
        destination
      ).catch(() => window.location.assign(destination));
    } catch (e) {
      toast.error(serverErrorMessage(e, INVALID_INVITE));
      setJoining(false);
    }
  };

  return (
    <AppShell bare>
      <div className="mx-auto max-w-md px-4 py-16">
        {loading || !hasHydrated ? (
          <Skeleton className="h-64 w-full rounded-2xl" />
        ) : !invite || error ? (
          <GlassCard variant="solid" className="p-6 text-center" role="alert">
            <h1 className="text-display text-h3 font-semibold">
              {INVALID_INVITE}
            </h1>
            <p className="text-muted-foreground text-p1 mt-2">
              Ask the atelier for a new link.
            </p>
          </GlassCard>
        ) : (
          <GlassCard variant="solid" className="space-y-5 p-6 text-center">
            {invite.atelierLogoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- ImageKit URL, already sized by the CDN
              <img
                src={invite.atelierLogoUrl}
                alt={`${invite.atelierName} logo`}
                className="mx-auto size-20 rounded-2xl object-cover"
              />
            )}
            <div>
              <h1 className="text-display text-h2 font-semibold tracking-tight">
                Join {invite.atelierName}
              </h1>
              <p className="text-muted-foreground text-p1 mt-2">
                You&apos;re invited as {invite.roleName}.
              </p>
            </div>
            {isAuthenticated ? (
              <Button
                className="w-full"
                onClick={() => void join()}
                loading={joining}
                loadingLabel="Joining..."
              >
                Join {invite.atelierName}
              </Button>
            ) : (
              <Button asChild className="w-full">
                <Link
                  href={`/auth?next=${encodeURIComponent(`/join/${token}`)}`}
                >
                  Sign in to join
                </Link>
              </Button>
            )}
          </GlassCard>
        )}
      </div>
    </AppShell>
  );
}
