"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { useAuthStore } from "@/lib/stores/auth";
import { ORDER_COLLABORATOR_INVITE } from "@/lib/graphql/queries/order";
import { ACCEPT_ORDER_COLLABORATOR_INVITE } from "@/lib/graphql/mutations/order";
import { extractErrorCode, serverErrorMessage } from "@/lib/graphql/error-code";
import type { GqlOrderCollaboratorInvitePreview } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

const INVALID_INVITE = "This invite is no longer valid";

export default function OrderInvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const { data, loading, error } = useQuery<{
    orderCollaboratorInvite: GqlOrderCollaboratorInvitePreview | null;
  }>(ORDER_COLLABORATOR_INVITE, { variables: { token } });
  const [accept] = useMutation<{
    acceptOrderCollaboratorInvite: { id: string; order: { id: string } };
  }>(ACCEPT_ORDER_COLLABORATOR_INVITE);
  const [accepting, setAccepting] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);

  const invite = data?.orderCollaboratorInvite ?? null;

  const join = async () => {
    setAccepting(true);
    setRefusal(null);
    setNeedsProfile(false);
    try {
      const { data: joined } = await accept({ variables: { token } });
      const orderId = joined?.acceptOrderCollaboratorInvite.order.id;
      if (!orderId) throw new Error(INVALID_INVITE);
      toast.success("You're on the order");
      router.push(`/orders/${orderId}`);
    } catch (e) {
      setRefusal(serverErrorMessage(e, INVALID_INVITE));
      setNeedsProfile(extractErrorCode(e) === "NEEDS_DESIGNER_PROFILE");
      setAccepting(false);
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
              Ask the designer for a new link.
            </p>
          </GlassCard>
        ) : (
          <GlassCard variant="solid" className="space-y-5 p-6 text-center">
            <div>
              <h1 className="text-display text-h2 font-semibold tracking-tight capitalize">
                Help on {invite.garment}
              </h1>
              <p className="text-muted-foreground text-p1 mt-2">
                {invite.inviterName}
                {invite.atelierName ? ` of ${invite.atelierName}` : ""} asked
                you to work on one order.
              </p>
            </div>
            <p className="text-p1 whitespace-pre-line">{invite.instructions}</p>
            {refusal && (
              <div role="alert" className="text-status-error-fg text-p2">
                <p>{refusal}</p>
                {needsProfile && (
                  <Link
                    href="/settings/become-designer"
                    className="mt-1 inline-block underline"
                  >
                    Become a designer
                  </Link>
                )}
              </div>
            )}
            {isAuthenticated ? (
              <Button
                className="w-full"
                onClick={() => void join()}
                loading={accepting}
                loadingLabel="Accepting..."
              >
                Accept
              </Button>
            ) : (
              <Button asChild className="w-full">
                <Link
                  href={`/auth?next=${encodeURIComponent(`/work/${token}`)}`}
                >
                  Sign in to accept
                </Link>
              </Button>
            )}
          </GlassCard>
        )}
      </div>
    </AppShell>
  );
}
