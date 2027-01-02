"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { apolloClient } from "@/lib/graphql/client";
import {
  ATELIER,
  ATELIER_MEMBERS,
  ATELIER_ROLES,
} from "@/lib/graphql/queries/atelier";
import {
  LEAVE_ATELIER,
  REMOVE_ATELIER_MEMBER,
  SET_ATELIER_MEMBER_ROLE,
  TRANSFER_ATELIER,
} from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { useSpecializations } from "@/lib/hooks/use-specializations";
import { memberStatus, skillNames } from "@/lib/utils/member-status";
import type {
  GqlAtelier,
  GqlAtelierMember,
  GqlAtelierRole,
} from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { MemberDetailsDialog } from "@/components/atelier/member-details-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Pending =
  | { action: "remove" | "transfer"; member: GqlAtelierMember }
  | { action: "leave" };

const FAILED = "Couldn't make that change. Try again.";

export default function AtelierMembersPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const skip = !isReady || !enabled;
  const atelierQuery = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id },
    skip,
  });
  const membersQuery = useQuery<{ atelierMembers: GqlAtelierMember[] }>(
    ATELIER_MEMBERS,
    { variables: { atelierId: id }, skip }
  );
  const refetchQueries = [
    { query: ATELIER_MEMBERS, variables: { atelierId: id } },
    { query: ATELIER, variables: { id } },
  ];
  const [remove] = useMutation(REMOVE_ATELIER_MEMBER, { refetchQueries });
  const [transfer] = useMutation(TRANSFER_ATELIER, { refetchQueries });
  const [leave] = useMutation(LEAVE_ATELIER);
  const [setRole] = useMutation(SET_ATELIER_MEMBER_ROLE, {
    refetchQueries: [{ query: ATELIER_MEMBERS, variables: { atelierId: id } }],
  });
  const rolesOn = useFeature("atelier_roles");
  const canManageMembers = (
    atelierQuery.data?.atelier?.viewerPermissions ?? []
  ).includes("manage_members");
  const canSetRoles = rolesOn && canManageMembers;
  const { specializations } = useSpecializations();
  const [editing, setEditing] = useState<GqlAtelierMember | null>(null);
  const rolesQuery = useQuery<{ atelierRoles: GqlAtelierRole[] }>(
    ATELIER_ROLES,
    { variables: { atelierId: id }, skip: skip || !canSetRoles }
  );
  const [pending, setPending] = useState<Pending | null>(null);
  const [working, setWorking] = useState(false);

  const atelier = atelierQuery.data?.atelier;
  const members = membersQuery.data?.atelierMembers;
  const error = atelierQuery.error ?? membersQuery.error;
  const ownerRoleId = members?.find((m) => m.isOwner)?.roleId;
  const assignable = (rolesQuery.data?.atelierRoles ?? []).filter(
    (role) => role.id !== ownerRoleId
  );

  const changeRole = async (member: GqlAtelierMember, roleId: string) => {
    const role = assignable.find((r) => r.id === roleId);
    try {
      await setRole({
        variables: { atelierId: id, userId: member.userId, roleId },
      });
      toast.success(`${member.name} is now ${role?.name ?? "updated"}`);
    } catch (e) {
      toast.error(serverErrorMessage(e, FAILED));
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setWorking(true);
    try {
      if (pending.action === "leave") {
        await leave({ variables: { atelierId: id } });
        await apolloClient.clearStore();
        window.location.assign("/dashboard");
        return;
      }
      if (pending.action === "remove") {
        await remove({
          variables: { atelierId: id, userId: pending.member.userId },
        });
        toast.success(`${pending.member.name} was removed`);
      } else {
        await transfer({
          variables: { id, newOwnerId: pending.member.userId },
        });
        toast.success(`${pending.member.name} now owns the atelier`);
      }
      setPending(null);
    } catch (e) {
      toast.error(serverErrorMessage(e, FAILED));
    } finally {
      setWorking(false);
    }
  };

  const dialog = pending && {
    title:
      pending.action === "leave"
        ? `Leave ${atelier?.name ?? "this atelier"}?`
        : pending.action === "remove"
          ? `Remove ${pending.member.name}?`
          : `Give the atelier to ${pending.member.name}?`,
    description:
      pending.action === "leave"
        ? "You lose access at once. An invite brings you back."
        : pending.action === "remove"
          ? "They lose access at once."
          : "They become the owner and you become an admin.",
    confirmLabel:
      pending.action === "leave"
        ? "Leave"
        : pending.action === "remove"
          ? "Remove"
          : "Make owner",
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
            Members
          </h1>
        </div>

        {error ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            {serverErrorMessage(error, "Couldn't load the members.")}
          </GlassCard>
        ) : !atelier || !members ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <ul className="space-y-3">
            {members.map((member) => (
              <li key={member.userId}>
                <GlassCard
                  variant="solid"
                  className="flex flex-wrap items-center gap-3 p-4"
                >
                  <Avatar className="size-10">
                    <AvatarImage
                      src={member.avatarUrl ?? undefined}
                      alt={member.name}
                    />
                    <AvatarFallback>{member.name.slice(0, 1)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-p1 truncate font-medium">
                      {member.name}
                      {member.isYou && " (you)"}
                    </p>
                    {canSetRoles &&
                    !member.isOwner &&
                    !member.isYou &&
                    assignable.length > 0 ? (
                      <Select
                        value={member.roleId ?? undefined}
                        onValueChange={(roleId) =>
                          void changeRole(member, roleId)
                        }
                      >
                        <SelectTrigger
                          size="sm"
                          className="mt-1 w-44"
                          aria-label={`Role of ${member.name}`}
                        >
                          <SelectValue placeholder="Pick a role" />
                        </SelectTrigger>
                        <SelectContent>
                          {assignable.map((role) => (
                            <SelectItem key={role.id} value={role.id}>
                              {role.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      member.roleName && (
                        <Badge variant="outline">{member.roleName}</Badge>
                      )
                    )}
                    <MemberSummary
                      member={member}
                      names={skillNames(member.skills, specializations)}
                    />
                  </div>
                  {(member.isYou || canManageMembers) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(member)}
                      aria-label={`Edit ${member.isYou ? "your details" : member.name}`}
                    >
                      Edit
                    </Button>
                  )}
                  {atelier.isOwner && !member.isOwner && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setPending({ action: "transfer", member })
                        }
                      >
                        Make owner
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-status-error-fg"
                        onClick={() => setPending({ action: "remove", member })}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                  {member.isYou && !member.isOwner && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPending({ action: "leave" })}
                    >
                      Leave atelier
                    </Button>
                  )}
                </GlassCard>
              </li>
            ))}
          </ul>
        )}

        <MemberDetailsDialog
          atelierId={id}
          member={editing}
          onClose={() => setEditing(null)}
        />

        <Dialog
          open={!!pending}
          onOpenChange={(open) => !open && setPending(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{dialog?.title}</DialogTitle>
              <DialogDescription>{dialog?.description}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button
                variant={
                  pending?.action === "transfer" ? "default" : "destructive"
                }
                onClick={() => void confirm()}
                loading={working}
                loadingLabel="Working..."
              >
                {dialog?.confirmLabel}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}

function MemberSummary({
  member,
  names,
}: {
  member: GqlAtelierMember;
  names: string[];
}) {
  const status = memberStatus(member);
  if (names.length === 0 && !status) return null;
  const shown = names.slice(0, 3).join(", ");
  const more = names.length > 3 ? ` +${names.length - 3}` : "";
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      {status && <Badge variant="secondary">{status}</Badge>}
      {names.length > 0 && (
        <span className="text-muted-foreground text-p2">
          {shown}
          {more}
        </span>
      )}
    </div>
  );
}
