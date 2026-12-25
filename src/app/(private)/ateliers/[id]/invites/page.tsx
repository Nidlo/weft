"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { APP_URL } from "@/lib/config";
import {
  ATELIER_INVITATIONS,
  ATELIER_ROLES,
} from "@/lib/graphql/queries/atelier";
import {
  INVITE_TO_ATELIER,
  REVOKE_ATELIER_INVITATION,
} from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import type {
  AtelierInvitationStatus,
  GqlAtelierInvitation,
  GqlAtelierRole,
} from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { ShareButtons } from "@/components/shared/share-buttons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_LABEL: Record<AtelierInvitationStatus, string> = {
  pending: "Waiting",
  used: "Joined",
  revoked: "Revoked",
  expired: "Expired",
};

const INVITE_FAILED = "Couldn't create the invite. Try again.";

export default function AtelierInvitesPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const skip = !isReady || !enabled;
  const roles = useQuery<{ atelierRoles: GqlAtelierRole[] }>(ATELIER_ROLES, {
    variables: { atelierId: id },
    skip,
  });
  const invitations = useQuery<{ atelierInvitations: GqlAtelierInvitation[] }>(
    ATELIER_INVITATIONS,
    { variables: { atelierId: id }, skip }
  );
  const refetchQueries = [
    { query: ATELIER_INVITATIONS, variables: { atelierId: id } },
  ];
  const [invite, { loading: inviting }] = useMutation<{
    inviteToAtelier: { link: string };
  }>(INVITE_TO_ATELIER, { refetchQueries });
  const [revoke] = useMutation(REVOKE_ATELIER_INVITATION, { refetchQueries });

  const [roleId, setRoleId] = useState("");
  const [contact, setContact] = useState("");
  const [link, setLink] = useState<string | null>(null);

  const assignable = (roles.data?.atelierRoles ?? []).filter(
    (role) => !(role.isDefault && role.name === "Owner")
  );
  const error = roles.error ?? invitations.error;

  const create = async () => {
    try {
      const { data } = await invite({
        variables: { atelierId: id, roleId, contact: contact.trim() || null },
      });
      setLink(data ? `${APP_URL}${data.inviteToAtelier.link}` : null);
      setContact("");
    } catch (e) {
      toast.error(serverErrorMessage(e, INVITE_FAILED));
    }
  };

  const revokeInvite = async (invitationId: string) => {
    try {
      await revoke({ variables: { id: invitationId } });
      toast.success("Invite revoked");
    } catch (e) {
      toast.error(serverErrorMessage(e, "Couldn't revoke the invite."));
    }
  };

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
            Invite people
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            Send a link that lets someone join with a role. Links last 7 days.
          </p>
        </div>

        {error ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            {serverErrorMessage(error, "Couldn't load the invites.")}
          </GlassCard>
        ) : !roles.data || !invitations.data ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <>
            <GlassCard variant="solid" className="space-y-4 p-6">
              <div className="space-y-2">
                <Label htmlFor="invite-role">Role</Label>
                <Select value={roleId} onValueChange={setRoleId}>
                  <SelectTrigger id="invite-role" className="h-11 w-full">
                    <SelectValue placeholder="Choose a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {assignable.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Field
                htmlFor="invite-contact"
                label="Email or phone (optional)"
                hint="Leave empty for a link anyone can use once."
              >
                <Input
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  autoComplete="off"
                  className="h-11"
                />
              </Field>
              <Button
                className="w-full"
                disabled={!roleId}
                onClick={() => void create()}
                loading={inviting}
                loadingLabel="Creating..."
              >
                Create invite
              </Button>
              {link && (
                <div className="space-y-3 border-t pt-4">
                  <p className="text-p1 break-all" data-testid="invite-link">
                    {link}
                  </p>
                  <ShareButtons
                    url={link}
                    title="Join our atelier on Nidlo"
                    message="Join our atelier on Nidlo:"
                  />
                </div>
              )}
            </GlassCard>

            <ul className="space-y-3">
              {invitations.data.atelierInvitations.map((invitation) => (
                <li key={invitation.id}>
                  <GlassCard
                    variant="solid"
                    className="flex items-center gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-p1 truncate font-medium">
                        {invitation.contact ?? "Open link"}
                      </p>
                      <p className="text-muted-foreground text-p2">
                        {invitation.roleName}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {STATUS_LABEL[invitation.status]}
                    </Badge>
                    {invitation.status === "pending" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void revokeInvite(invitation.id)}
                      >
                        Revoke
                      </Button>
                    )}
                  </GlassCard>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </AppShell>
  );
}
