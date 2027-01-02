"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import {
  ADD_DISPUTE_EVIDENCE,
  OPEN_DISPUTE,
} from "@/lib/graphql/mutations/order";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import { TransitionPhotoPicker } from "@/components/order/transition-photo-picker";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

const REASON_MIN = 10;
const REASON_MAX = 2000;
const NOTE_MAX = 255;

type OrderDisputeFormProps = {
  onDone: () => void;
  onClose: () => void;
} & (
  | { orderId: string; disputeId?: undefined }
  | { disputeId: string; orderId?: undefined }
);

/** Opens a problem on the order, or adds photos to one when given its id. */
export function OrderDisputeForm({
  orderId,
  disputeId,
  onDone,
  onClose,
}: OrderDisputeFormProps) {
  const adding = disputeId !== undefined;
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [openDispute, { loading: opening }] = useMutation(OPEN_DISPUTE);
  const [addEvidence, { loading: sending }] = useMutation(ADD_DISPUTE_EVIDENCE);
  const loading = opening || sending;
  const trimmed = text.trim();
  const ready = adding ? files.length > 0 : trimmed.length >= REASON_MIN;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      if (adding) {
        await addEvidence({
          variables: {
            disputeId,
            photos: files,
            ...(trimmed ? { note: trimmed } : {}),
          },
        });
      } else {
        await openDispute({
          variables: {
            orderId,
            reason: trimmed,
            ...(files.length > 0 ? { photos: files } : {}),
          },
        });
      }
      toast.success(adding ? "Photos added" : "Problem reported");
      onClose();
      onDone();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{adding ? "Add photos" : "Report a problem"}</DialogTitle>
        <DialogDescription>
          {adding
            ? "Nidlo and the other side of the order see these."
            : "Nidlo and the other side of the order see what you write and your photos."}
        </DialogDescription>
      </DialogHeader>

      {adding ? (
        <Field htmlFor="dispute-note" label="Note">
          <Textarea
            id="dispute-note"
            value={text}
            maxLength={NOTE_MAX}
            rows={2}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      ) : (
        <Field
          htmlFor="dispute-reason"
          label="What went wrong?"
          hint={`At least ${REASON_MIN} characters.`}
          required
        >
          <Textarea
            id="dispute-reason"
            value={text}
            maxLength={REASON_MAX}
            rows={4}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      )}

      <TransitionPhotoPicker
        files={files}
        onChange={setFiles}
        disabled={loading}
        hint={adding ? "Add at least one." : "Optional, but they help."}
      />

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
          loadingLabel="Sending..."
          disabled={!ready}
        >
          {adding ? "Add photos" : "Send report"}
        </Button>
      </DialogFooter>
    </form>
  );
}
