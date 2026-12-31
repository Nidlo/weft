"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import {
  APPROVE_CHECK_IN,
  POST_CHECK_IN,
  REQUEST_CHECK_IN_CHANGES,
} from "@/lib/graphql/mutations/order";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import type { GqlOrderUpdate } from "@/types/graphql";
import { TransitionPhotoPicker } from "@/components/order/transition-photo-picker";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";
import { ImageLightbox } from "@/components/ui/image-lightbox";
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

interface CheckInCardProps {
  orderId: string;
  /** The check-in on the current stage waiting for review. */
  pending: GqlOrderUpdate | null;
  /** The viewer is on the order and may post a check-in. */
  canPost: boolean;
  /** The viewer may approve or send back a check-in. */
  canReview: boolean;
  onChanged: () => void;
}

/** Show the work on the current stage, and approve it or send it back. Team only. */
export function CheckInCard({
  orderId,
  pending,
  canPost,
  canReview,
  onChanged,
}: CheckInCardProps) {
  const [postOpen, setPostOpen] = useState(false);
  const [changesOpen, setChangesOpen] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [approve, { loading: approving }] = useMutation(APPROVE_CHECK_IN);
  const photos = pending?.photos ?? [];

  async function handleApprove() {
    try {
      await approve({ variables: { orderId } });
      toast.success("Check-in approved");
      onChanged();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }

  return (
    <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
      {pending ? (
        <div>
          <p className="text-p1 font-semibold">
            Check-in from {pending.updatedBy?.fullName ?? "a team member"}
          </p>
          {pending.notes && (
            <p className="text-p1 mt-1 whitespace-pre-line">{pending.notes}</p>
          )}
          {photos.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {photos.map((url, i) => (
                <button
                  type="button"
                  key={url}
                  onClick={() => setLightbox(i)}
                  aria-label={`Open check-in photo ${i + 1} of ${photos.length}`}
                  className="ring-offset-background focus-visible:ring-ring relative size-20 shrink-0 overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <Image
                    src={url}
                    alt={`Check-in photo ${i + 1}`}
                    fill
                    sizes="80px"
                    loading="lazy"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
          {canReview ? (
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                onClick={handleApprove}
                loading={approving}
                loadingLabel="Approving..."
              >
                Approve
              </Button>
              <Button variant="outline" onClick={() => setChangesOpen(true)}>
                Request changes
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground text-p2 mt-3">
              Waiting for review
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-p1">
            Done with this stage? Send photos and a note for review.
          </p>
          {canPost && (
            <Button onClick={() => setPostOpen(true)}>Send check-in</Button>
          )}
        </div>
      )}

      <NoteDialog
        open={postOpen}
        onOpenChange={setPostOpen}
        title="Send check-in"
        description="The people who assign work get a notification. The order waits here until they review it."
        submitLabel="Send check-in"
        loadingLabel="Sending..."
        withPhotos
        mutation={POST_CHECK_IN}
        orderId={orderId}
        successMessage="Check-in sent"
        onDone={onChanged}
      />
      <NoteDialog
        open={changesOpen}
        onOpenChange={setChangesOpen}
        title="Request changes"
        description="The stage stays open, and they see your note."
        submitLabel="Send"
        loadingLabel="Sending..."
        mutation={REQUEST_CHECK_IN_CHANGES}
        orderId={orderId}
        successMessage="Changes requested"
        onDone={onChanged}
      />

      <ImageLightbox
        images={photos.map((url) => ({ url }))}
        index={lightbox}
        onIndexChange={setLightbox}
        onClose={() => setLightbox(null)}
      />
    </GlassCard>
  );
}

interface NoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  loadingLabel: string;
  withPhotos?: boolean;
  mutation: typeof POST_CHECK_IN;
  orderId: string;
  successMessage: string;
  onDone: () => void;
}

function NoteDialog({ open, onOpenChange, ...rest }: NoteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && <NoteForm {...rest} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function NoteForm({
  title,
  description,
  submitLabel,
  loadingLabel,
  withPhotos = false,
  mutation,
  orderId,
  successMessage,
  onDone,
  onClose,
}: Omit<NoteDialogProps, "open" | "onOpenChange"> & { onClose: () => void }) {
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [send, { loading }] = useMutation(mutation);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await send({
        variables: {
          orderId,
          note: note.trim(),
          ...(withPhotos && files.length > 0 ? { photos: files } : {}),
        },
      });
      toast.success(successMessage);
      onClose();
      onDone();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <Field htmlFor="check-in-note" label="Note" required>
        <Textarea
          id="check-in-note"
          value={note}
          maxLength={NOTE_MAX}
          rows={3}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      {withPhotos && (
        <TransitionPhotoPicker
          files={files}
          onChange={setFiles}
          disabled={loading}
        />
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
        <Button
          type="submit"
          loading={loading}
          loadingLabel={loadingLabel}
          disabled={note.trim() === ""}
        >
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
