"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import { LOG_ORDER_CALL } from "@/lib/graphql/mutations/order";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import { describeActivity } from "@/lib/utils/order-activity";
import type { GqlOrderActivityEntry } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const NOTE_MAX = 1000;

interface OrderActivityProps {
  orderId: string;
  entries: GqlOrderActivityEntry[];
  onChanged: () => void;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** The team's record of every change to the order and every call made about it. */
export function OrderActivity({
  orderId,
  entries,
  onChanged,
}: OrderActivityProps) {
  const [open, setOpen] = useState(false);

  return (
    <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-p2">
          Only people on this order see this.
        </p>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Log a call
        </Button>
      </div>

      {entries.length === 0 ? (
        <p className="text-muted-foreground text-p1">No changes yet.</p>
      ) : (
        <ol className="space-y-3">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="border-border border-b pb-3 last:border-0"
            >
              <p className="text-p1">{describeActivity(entry)}</p>
              {entry.note && (
                <p className="text-p1 text-muted-foreground mt-1 whitespace-pre-line">
                  {entry.note}
                </p>
              )}
              <p className="text-muted-foreground text-p2 mt-1">
                {entry.actorName
                  ? `${entry.actorName}, ${formatWhen(entry.createdAt)}`
                  : formatWhen(entry.createdAt)}
              </p>
            </li>
          ))}
        </ol>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {open && (
            <CallForm
              orderId={orderId}
              onClose={() => setOpen(false)}
              onSaved={onChanged}
            />
          )}
        </DialogContent>
      </Dialog>
    </GlassCard>
  );
}

function CallForm({
  orderId,
  onClose,
  onSaved,
}: {
  orderId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [logCall, { loading }] = useMutation(LOG_ORDER_CALL);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await logCall({ variables: { orderId, note: note.trim() } });
      toast.success("Call logged");
      onClose();
      onSaved();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Log a call</DialogTitle>
        <DialogDescription>
          Note a call or message outside the app. It stays on the timeline and
          can&apos;t be edited.
        </DialogDescription>
      </DialogHeader>

      <Field htmlFor="call-note" label="Note" required>
        <Textarea
          id="call-note"
          value={note}
          maxLength={NOTE_MAX}
          rows={3}
          placeholder="e.g. Client wants a longer hem"
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      {error && (
        <p role="alert" className="text-status-error-fg text-p2">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={loading}
          loadingLabel="Saving..."
          disabled={note.trim() === ""}
        >
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
