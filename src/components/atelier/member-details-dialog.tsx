"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import { UPDATE_ATELIER_MEMBER } from "@/lib/graphql/mutations/atelier";
import { ATELIER_MEMBERS } from "@/lib/graphql/queries/atelier";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import { useSpecializations } from "@/lib/hooks/use-specializations";
import { cn } from "@/lib/utils";
import type { GqlAtelierMember, MemberAvailability } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MAX_SKILLS = 10;

const AVAILABILITY: { value: MemberAvailability; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "busy", label: "Busy" },
  { value: "away", label: "Away" },
];

/** Edit one atelier member's skills and availability. */
export function MemberDetailsDialog({
  atelierId,
  member,
  onClose,
}: {
  atelierId: string;
  member: GqlAtelierMember | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!member} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {member && (
          <MemberDetailsForm
            key={member.userId}
            atelierId={atelierId}
            member={member}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function MemberDetailsForm({
  atelierId,
  member,
  onClose,
}: {
  atelierId: string;
  member: GqlAtelierMember;
  onClose: () => void;
}) {
  const { specializations } = useSpecializations();
  const [skills, setSkills] = useState<string[]>(member.skills);
  const [availability, setAvailability] = useState<MemberAvailability>(
    member.availability
  );
  const [awayUntil, setAwayUntil] = useState(member.awayUntil ?? "");
  const [error, setError] = useState<string | null>(null);
  const [save, { loading }] = useMutation(UPDATE_ATELIER_MEMBER, {
    refetchQueries: [{ query: ATELIER_MEMBERS, variables: { atelierId } }],
  });

  const toggle = (slug: string) =>
    setSkills((current) =>
      current.includes(slug)
        ? current.filter((s) => s !== slug)
        : current.length < MAX_SKILLS
          ? [...current, slug]
          : current
    );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await save({
        variables: {
          atelierId,
          userId: member.userId,
          skills,
          availability,
          awayUntil: availability === "away" ? awayUntil || null : null,
        },
      });
      toast.success("Saved");
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader>
        <DialogTitle>{member.isYou ? "Your details" : member.name}</DialogTitle>
        <DialogDescription>
          Skills and availability show when someone assigns work.
        </DialogDescription>
      </DialogHeader>

      <fieldset className="space-y-2">
        <legend className="text-p2 font-medium">
          Skills ({skills.length}/{MAX_SKILLS})
        </legend>
        <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
          {specializations.map((spec) => {
            const on = skills.includes(spec.slug);
            return (
              <button
                key={spec.slug}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(spec.slug)}
                className={cn(
                  "text-p2 focus-visible:ring-ring rounded-full border px-3 py-1.5 outline-none focus-visible:ring-2",
                  on
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border hover:bg-muted"
                )}
              >
                {spec.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="member-availability">Availability</Label>
        <Select
          value={availability}
          onValueChange={(value) =>
            setAvailability(value as MemberAvailability)
          }
        >
          <SelectTrigger id="member-availability" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AVAILABILITY.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {availability === "away" && (
        <div className="space-y-2">
          <Label htmlFor="member-away-until">Away until</Label>
          <Input
            id="member-away-until"
            type="date"
            className="h-11"
            value={awayUntil}
            onChange={(event) => setAwayUntil(event.target.value)}
            required
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-status-error-fg text-p2">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={loading} loadingLabel="Saving...">
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
