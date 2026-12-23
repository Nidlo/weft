"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, PauseCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useResumeOrder } from "@/lib/hooks/use-orders";
import type { GqlBlueprintDraft } from "@/types/graphql";

interface ResumeOrderPanelProps {
  draft: GqlBlueprintDraft;
}

function friendlyResumeError(err: unknown): string {
  const raw = err instanceof Error ? err.message.toLowerCase() : "";
  if (raw.includes("future")) return "Pick a deadline that is in the future.";
  if (raw.includes("paused")) return "This order is no longer paused.";
  if (raw.includes("participant"))
    return "You are not a participant on this order.";
  if (raw.includes("network") || raw.includes("fetch"))
    return "We could not reach the server. Check your connection and try again.";
  return "We could not resume the order. Please try again.";
}

export function ResumeOrderPanel({ draft }: ResumeOrderPanelProps) {
  const router = useRouter();
  const { resumeOrder, loading } = useResumeOrder();
  const [deadline, setDeadline] = useState<string>(
    draft.proposedDeadline ?? ""
  );
  const [note, setNote] = useState("");

  if (!draft.pausedFromOrderId) return null;

  // Once the draft has been folded back into the order it points to
  // convertedOrderId; show a static note instead of the resume form.
  if (draft.status === "converted" && draft.convertedOrderId) {
    return (
      <GlassCard className="rounded-xl p-5">
        <div className="text-p1 flex items-center gap-2 font-semibold">
          <PauseCircle className="size-4" aria-hidden />
          Resumed
        </div>
        <p className="text-muted-foreground text-p2 mt-1">
          This draft has been resumed into the original order.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3 after:absolute after:-inset-1.5"
          onClick={() =>
            router.push(
              `/orders/${draft.convertedOrderId ?? draft.pausedFromOrderId}`
            )
          }
        >
          Open order
          <ArrowRight aria-hidden />
        </Button>
      </GlassCard>
    );
  }

  const handleResume = async () => {
    if (!deadline || !draft.pausedFromOrderId) return;
    try {
      const order = await resumeOrder({
        orderId: draft.pausedFromOrderId,
        deadline,
        blueprint: draft.blueprint,
        budgetMin: draft.budgetMin ?? undefined,
        budgetMax: draft.budgetMax ?? undefined,
        note: note.trim() || undefined,
      });
      if (order) {
        toast.success("Order resumed.");
        router.push(`/orders/${order.id}`);
      }
    } catch (err) {
      toast.error(friendlyResumeError(err));
    }
  };

  return (
    <GlassCard className="rounded-xl p-5">
      <div className="text-p1 flex items-center gap-2 font-semibold">
        <PauseCircle className="size-4" aria-hidden />
        Paused from an order
      </div>
      <p className="text-muted-foreground text-p2 mt-1.5">
        This draft was created when you paused an active order. The order is
        held with its deposit + history intact. Set a fresh deadline below to
        resume it. Any blueprint or budget edits you have made on the draft will
        be applied to the order.
      </p>

      <div className="mt-4 space-y-4">
        <Field htmlFor="resume-deadline" label="New deadline" required>
          <Input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="focus-within:border-primary focus-within:ring-ring/40 h-11 focus-within:ring-2"
          />
        </Field>
        <Field htmlFor="resume-note" label="Note for the timeline">
          <Textarea
            placeholder="e.g. Client is ready, fabric arrives next week"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
          />
        </Field>
      </div>

      <div className="mt-4">
        <Button
          size="lg"
          onClick={handleResume}
          disabled={!deadline}
          loading={loading}
          loadingLabel="Resuming..."
        >
          Resume order
          <ArrowRight aria-hidden />
        </Button>
      </div>
    </GlassCard>
  );
}
