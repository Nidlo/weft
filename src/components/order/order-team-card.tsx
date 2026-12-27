"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { ATELIER_MEMBERS } from "@/lib/graphql/queries/atelier";
import {
  ASSIGN_ORDER,
  RELEASE_ORDER_ASSIGNMENT,
} from "@/lib/graphql/mutations/order";
import {
  extractErrorCode,
  extractErrorMessage,
} from "@/lib/graphql/error-code";
import type { GqlAtelierMember, GqlOrderAssignment } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";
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

interface OrderTeamCardProps {
  orderId: string;
  assignments: GqlOrderAssignment[];
  /** The atelier the viewer acts in; members are picked from it. */
  atelierId: string | null;
  canAssign: boolean;
  onChanged: () => void;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
  });
}

/** Who is on this atelier order with their tasks, and who was before. */
export function OrderTeamCard({
  orderId,
  assignments,
  atelierId,
  canAssign,
  onChanged,
}: OrderTeamCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [releaseAssignment] = useMutation(RELEASE_ORDER_ASSIGNMENT);
  const onIt = assignments.filter((a) => a.releasedAt === null);
  const released = assignments.filter((a) => a.releasedAt !== null).reverse();
  const manage = canAssign && !!atelierId;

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
                  <p className="text-p1 font-semibold">{a.assigneeName}</p>
                  <p className="text-p1 mt-1 whitespace-pre-line">
                    {a.instructions}
                  </p>
                  <p className="text-muted-foreground text-p2 mt-1">
                    {a.assignedByName
                      ? `Assigned by ${a.assignedByName}, ${formatWhen(a.createdAt)}`
                      : `Assigned ${formatWhen(a.createdAt)}`}
                  </p>
                </div>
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

      {manage && (
        <Button onClick={() => setDialogOpen(true)}>Assign someone</Button>
      )}

      {released.length > 0 && (
        <div>
          <p className="text-muted-foreground text-p2 font-semibold tracking-[0.16em] uppercase">
            Released
          </p>
          <ul className="text-p2 mt-2 space-y-1">
            {released.map((a) => (
              <li key={a.id}>
                {a.assigneeName}: {a.instructions}, released{" "}
                {a.releasedAt ? formatWhen(a.releasedAt) : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {atelierId && (
        <AssignDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          orderId={orderId}
          atelierId={atelierId}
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
  onAssigned,
  onCancel,
}: Omit<AssignDialogProps, "open" | "onOpenChange"> & {
  onCancel: () => void;
}) {
  const [userId, setUserId] = useState("");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const { data } = useQuery<{ atelierMembers: GqlAtelierMember[] }>(
    ATELIER_MEMBERS,
    { variables: { atelierId } }
  );
  const [assignOrder, { loading }] = useMutation(ASSIGN_ORDER);
  const members = (data?.atelierMembers ?? []).filter(
    (m) => !onItUserIds.includes(m.userId)
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNeedsProfile(false);
    try {
      await assignOrder({
        variables: { orderId, userId, instructions: instructions.trim() },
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
          <SelectValue placeholder="Pick a member" />
        </SelectTrigger>
        <SelectContent>
          {members.map((m) => (
            <SelectItem key={m.userId} value={m.userId}>
              {m.isYou ? `${m.name} (you)` : m.name}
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
