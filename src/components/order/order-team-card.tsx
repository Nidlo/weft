"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { APP_URL } from "@/lib/config";
import { ATELIER_MEMBERS } from "@/lib/graphql/queries/atelier";
import {
  ASSIGN_ORDER,
  HAND_OFF_ORDER_ASSIGNMENT,
  INVITE_ORDER_COLLABORATOR,
  RELEASE_ORDER_ASSIGNMENT,
  REVOKE_ORDER_COLLABORATOR_INVITE,
} from "@/lib/graphql/mutations/order";
import {
  extractErrorCode,
  extractErrorMessage,
} from "@/lib/graphql/error-code";
import { stageName, stageOptions } from "@/lib/utils/order";
import type {
  GqlAtelierMember,
  GqlHandOffCandidate,
  GqlOrderAssignment,
  GqlOrderCollaboratorInvite,
  GqlOrderStep,
} from "@/types/graphql";
import { ShareButtons } from "@/components/shared/share-buttons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSpecializations } from "@/lib/hooks/use-specializations";
import { memberStatus, skillNames } from "@/lib/utils/member-status";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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

const INSTRUCTIONS_MAX = 500;
const WHOLE_ORDER = "whole";

interface OrderTeamCardProps {
  orderId: string;
  assignments: GqlOrderAssignment[];
  /** Pending invites for designers from outside. */
  invites: GqlOrderCollaboratorInvite[];
  /** The atelier the viewer acts in; members are picked from it. */
  atelierId: string | null;
  /** The viewer may put people on this order or take them off. */
  canAssign: boolean;
  /** The order's own stages; empty when it uses Nidlo's. */
  steps: GqlOrderStep[];
  viewerId: string | null;
  /** Who the viewer may hand the next stage to; empty unless they hold the current one. */
  handOffTo: GqlHandOffCandidate[];
  onChanged: () => void;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
  });
}

/** Who is on this order with their tasks, who is invited, and who was before. */
export function OrderTeamCard({
  orderId,
  assignments,
  invites,
  atelierId,
  canAssign,
  steps,
  viewerId,
  handOffTo,
  onChanged,
}: OrderTeamCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [handOffOpen, setHandOffOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [releaseAssignment] = useMutation(RELEASE_ORDER_ASSIGNMENT);
  const [revokeInvite] = useMutation(REVOKE_ORDER_COLLABORATOR_INVITE);
  const onIt = assignments.filter((a) => a.releasedAt === null);
  const released = assignments.filter((a) => a.releasedAt !== null).reverse();
  const manage = canAssign;
  const myStage =
    handOffTo.length > 0
      ? onIt.find((a) => a.assigneeId === viewerId && (a.stepId || a.stage))
      : undefined;
  const handedTo = (a: GqlOrderAssignment) =>
    assignments.find((next) => next.handedFromId === a.id);

  async function revoke(invite: GqlOrderCollaboratorInvite) {
    setRevokingId(invite.id);
    try {
      await revokeInvite({ variables: { id: invite.id } });
      toast.success("Invite revoked");
      onChanged();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRevokingId(null);
    }
  }

  async function release(assignment: GqlOrderAssignment) {
    setReleasingId(assignment.id);
    try {
      await releaseAssignment({ variables: { id: assignment.id } });
      toast.success(`${assignment.assigneeName} released`);
      onChanged();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setReleasingId(null);
    }
  }

  return (
    <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
      {onIt.length > 0 ? (
        <div>
          <p className="text-muted-foreground text-p2 font-semibold tracking-[0.16em] uppercase">
            On it
          </p>
          <ul className="mt-2 space-y-4">
            {onIt.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-p1 flex flex-wrap items-center gap-2 font-semibold">
                    {a.assigneeName}
                    {stageName(a, steps) && (
                      <Badge variant="neutral">{stageName(a, steps)}</Badge>
                    )}
                    {a.external && <Badge variant="neutral">Outside</Badge>}
                  </p>
                  <p className="text-p1 mt-1 whitespace-pre-line">
                    {a.instructions}
                  </p>
                  <p className="text-muted-foreground text-p2 mt-1">
                    {a.assignedByName
                      ? `Assigned by ${a.assignedByName}, ${formatWhen(a.createdAt)}`
                      : `Assigned ${formatWhen(a.createdAt)}`}
                  </p>
                </div>
                {myStage?.id === a.id && (
                  <Button size="sm" onClick={() => setHandOffOpen(true)}>
                    Hand off
                  </Button>
                )}
                {manage && (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Release ${a.assigneeName}`}
                    onClick={() => release(a)}
                    loading={releasingId === a.id}
                    loadingLabel="Releasing..."
                  >
                    Release
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted-foreground text-p1">
          Nobody is on this order yet.
        </p>
      )}

      {manage && invites.length > 0 && (
        <div>
          <p className="text-muted-foreground text-p2 font-semibold tracking-[0.16em] uppercase">
            Invited
          </p>
          <ul className="mt-2 space-y-3">
            {invites.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-wrap items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-p1 font-semibold break-all">
                    {invite.contact}
                  </p>
                  <p className="text-p2 text-muted-foreground mt-1">
                    {invite.instructions}, until {formatWhen(invite.expiresAt)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Revoke invite for ${invite.contact}`}
                  onClick={() => revoke(invite)}
                  loading={revokingId === invite.id}
                  loadingLabel="Revoking..."
                >
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {manage && (
        <div className="flex flex-wrap gap-3">
          {atelierId && (
            <Button onClick={() => setDialogOpen(true)}>Assign someone</Button>
          )}
          <Button variant="outline" onClick={() => setInviteOpen(true)}>
            Invite from outside
          </Button>
        </div>
      )}

      {released.length > 0 && (
        <div>
          <p className="text-muted-foreground text-p2 font-semibold tracking-[0.16em] uppercase">
            Released
          </p>
          <ul className="text-p2 mt-2 space-y-1">
            {released.map((a) => {
              const next = handedTo(a);
              if (next) {
                return (
                  <li key={a.id}>
                    <p>
                      {stageName(a, steps) ?? "Work"} done by {a.assigneeName},
                      handed to {next.assigneeName},{" "}
                      {formatWhen(next.createdAt)}
                    </p>
                    <p className="text-muted-foreground whitespace-pre-line">
                      {next.instructions}
                    </p>
                  </li>
                );
              }
              return (
                <li key={a.id}>
                  {a.assigneeName}: {a.instructions}, released{" "}
                  {a.releasedAt ? formatWhen(a.releasedAt) : ""}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {manage && (
        <InviteDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          orderId={orderId}
          onInvited={onChanged}
        />
      )}

      {myStage && (
        <HandOffDialog
          open={handOffOpen}
          onOpenChange={setHandOffOpen}
          assignmentId={myStage.id}
          stage={stageName(myStage, steps) ?? "this stage"}
          candidates={handOffTo}
          onHandedOff={() => {
            setHandOffOpen(false);
            onChanged();
          }}
        />
      )}

      {manage && atelierId && (
        <AssignDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          orderId={orderId}
          atelierId={atelierId}
          steps={steps}
          onItUserIds={onIt.map((a) => a.assigneeId)}
          onAssigned={() => {
            setDialogOpen(false);
            onChanged();
          }}
        />
      )}
    </GlassCard>
  );
}

interface AssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  atelierId: string;
  /** Members already on the order; they can't be picked again. */
  onItUserIds: string[];
  steps: GqlOrderStep[];
  onAssigned: () => void;
}

function AssignDialog({ open, onOpenChange, ...rest }: AssignDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && <AssignForm {...rest} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function AssignForm({
  orderId,
  atelierId,
  onItUserIds,
  steps,
  onAssigned,
  onCancel,
}: Omit<AssignDialogProps, "open" | "onOpenChange"> & {
  onCancel: () => void;
}) {
  const [userId, setUserId] = useState("");
  const [stageKey, setStageKey] = useState(WHOLE_ORDER);
  const stages = stageOptions(steps);
  const stage = stages.find((option) => option.key === stageKey);
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const { data } = useQuery<{ atelierMembers: GqlAtelierMember[] }>(
    ATELIER_MEMBERS,
    { variables: { atelierId } }
  );
  const [assignOrder, { loading }] = useMutation(ASSIGN_ORDER);
  const { specializations } = useSpecializations();
  const members = (data?.atelierMembers ?? []).filter(
    (m) => !onItUserIds.includes(m.userId)
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNeedsProfile(false);
    try {
      await assignOrder({
        variables: {
          orderId,
          userId,
          instructions: instructions.trim(),
          stepId: stage?.stepId ?? null,
          stage: stage && !stage.stepId ? stage.status : null,
        },
      });
      toast.success("Order assigned");
      onAssigned();
    } catch (err) {
      setError(extractErrorMessage(err));
      setNeedsProfile(extractErrorCode(err) === "NEEDS_DESIGNER_PROFILE");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Assign someone</DialogTitle>
        <DialogDescription>
          They get a notification and find it under My work.
        </DialogDescription>
      </DialogHeader>

      <Select value={userId} onValueChange={setUserId}>
        <SelectTrigger aria-label="Member" className="h-11 w-full">
          <SelectValue placeholder="Pick a member">
            {members.find((m) => m.userId === userId)?.name}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {members.map((m) => (
            <SelectItem key={m.userId} value={m.userId}>
              <span className="flex flex-col items-start">
                <span>{m.isYou ? `${m.name} (you)` : m.name}</span>
                <span className="text-muted-foreground text-p2">
                  {memberLine(m, skillNames(m.skills, specializations))}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={stageKey} onValueChange={setStageKey}>
        <SelectTrigger aria-label="Stage" className="h-11 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={WHOLE_ORDER}>Whole order</SelectItem>
          {stages.map((option) => (
            <SelectItem key={option.key} value={option.key}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Field htmlFor="assign-instructions" label="Instructions" required>
        <Textarea
          id="assign-instructions"
          value={instructions}
          maxLength={INSTRUCTIONS_MAX}
          rows={3}
          placeholder="e.g. Cut and sew the skirt"
          onChange={(e) => setInstructions(e.target.value)}
        />
      </Field>

      {error && (
        <div role="alert" className="text-status-error-fg text-p2">
          <p>{error}</p>
          {needsProfile && (
            <p className="mt-1">
              They can add one under Settings, Become a designer.
            </p>
          )}
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={loading}
          loadingLabel="Assigning..."
          disabled={!userId || instructions.trim() === ""}
        >
          Assign
        </Button>
      </DialogFooter>
    </form>
  );
}

interface InviteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  onInvited: () => void;
}

function InviteDialog({ open, onOpenChange, ...rest }: InviteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && <InviteForm {...rest} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function InviteForm({
  orderId,
  onInvited,
  onDone,
}: Omit<InviteDialogProps, "open" | "onOpenChange"> & {
  onDone: () => void;
}) {
  const [contact, setContact] = useState("");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [invite, { loading }] = useMutation<{
    inviteOrderCollaborator: { id: string; link: string | null };
  }>(INVITE_ORDER_COLLABORATOR);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNeedsProfile(false);
    try {
      const { data } = await invite({
        variables: {
          orderId,
          contact: contact.trim(),
          instructions: instructions.trim(),
        },
      });
      const path = data?.inviteOrderCollaborator.link;
      setLink(path ? `${APP_URL}${path}` : null);
      onInvited();
    } catch (err) {
      setError(extractErrorMessage(err));
      setNeedsProfile(extractErrorCode(err) === "NEEDS_DESIGNER_PROFILE");
    }
  }

  if (link) {
    return (
      <div className="space-y-4">
        <DialogHeader>
          <DialogTitle>Invite ready</DialogTitle>
          <DialogDescription>
            Send this link. Only the person you named can use it, within 7 days.
          </DialogDescription>
        </DialogHeader>
        <p className="text-p1 break-all" data-testid="collaborator-invite-link">
          {link}
        </p>
        <ShareButtons
          url={link}
          title="Work on an order with me on Nidlo"
          message="Join me on this order on Nidlo:"
        />
        <DialogFooter>
          <Button type="button" onClick={onDone}>
            Done
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Invite from outside</DialogTitle>
        <DialogDescription>
          They see only this order, without the price, until you release them.
        </DialogDescription>
      </DialogHeader>

      <Field htmlFor="invite-contact" label="Email or phone" required>
        <Input
          id="invite-contact"
          value={contact}
          autoComplete="off"
          placeholder="e.g. esi@example.com"
          onChange={(e) => setContact(e.target.value)}
        />
      </Field>

      <Field htmlFor="invite-instructions" label="Task" required>
        <Textarea
          id="invite-instructions"
          value={instructions}
          maxLength={INSTRUCTIONS_MAX}
          rows={3}
          placeholder="e.g. Beading on the bodice"
          onChange={(e) => setInstructions(e.target.value)}
        />
      </Field>

      {error && (
        <div role="alert" className="text-status-error-fg text-p2">
          <p>{error}</p>
          {needsProfile && (
            <p className="mt-1">
              They can add one under Settings, Become a designer.
            </p>
          )}
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={loading}
          loadingLabel="Creating..."
          disabled={contact.trim() === "" || instructions.trim() === ""}
        >
          Create invite
        </Button>
      </DialogFooter>
    </form>
  );
}

interface HandOffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignmentId: string;
  /** The stage being finished. */
  stage: string;
  candidates: GqlHandOffCandidate[];
  onHandedOff: () => void;
}

function HandOffDialog({ open, onOpenChange, ...rest }: HandOffDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && <HandOffForm {...rest} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function HandOffForm({
  assignmentId,
  stage,
  candidates,
  onHandedOff,
  onCancel,
}: Omit<HandOffDialogProps, "open" | "onOpenChange"> & {
  onCancel: () => void;
}) {
  const [toUserId, setToUserId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [handOff, { loading }] = useMutation(HAND_OFF_ORDER_ASSIGNMENT);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await handOff({
        variables: { id: assignmentId, toUserId, note: note.trim() },
      });
      toast.success("Handed off");
      onHandedOff();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Hand off</DialogTitle>
        <DialogDescription>
          {stage} is marked done and the order moves to the next stage. They get
          a notification with your note.
        </DialogDescription>
      </DialogHeader>

      <Select value={toUserId} onValueChange={setToUserId}>
        <SelectTrigger aria-label="Hand off to" className="h-11 w-full">
          <SelectValue placeholder="Pick a member" />
        </SelectTrigger>
        <SelectContent>
          {candidates.map((c) => (
            <SelectItem key={c.userId} value={c.userId}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Field htmlFor="hand-off-note" label="Note" required>
        <Textarea
          id="hand-off-note"
          value={note}
          maxLength={INSTRUCTIONS_MAX}
          rows={3}
          placeholder="e.g. Hem is pinned, beads are in the blue box"
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      {error && (
        <p role="alert" className="text-status-error-fg text-p2">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={loading}
          loadingLabel="Handing off..."
          disabled={!toUserId || note.trim() === ""}
        >
          Hand off
        </Button>
      </DialogFooter>
    </form>
  );
}

function memberLine(member: GqlAtelierMember, skills: string[]): string {
  return [
    skills.slice(0, 3).join(", "),
    `${member.openWork} open`,
    memberStatus(member),
  ]
    .filter(Boolean)
    .join(" · ");
}
