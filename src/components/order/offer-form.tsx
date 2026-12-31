"use client";

import { useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";

import { extractErrorMessage } from "@/lib/graphql/error-code";
import { useProposeOrderPrice } from "@/lib/hooks/use-orders";
import type { GqlOrderDetail } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const MESSAGE_MAX = 1000;

interface OfferFormProps {
  order: GqlOrderDetail;
  /** Price the field starts at, in GHS. */
  defaultAmountGhs?: string;
  submitLabel: string;
  cancelLabel: string;
  onCancel: () => void;
  onSent: () => void;
}

/** Offer the other side of an order a price and, optionally, a new deadline. */
export function OfferForm({
  order,
  defaultAmountGhs = "",
  submitLabel,
  cancelLabel,
  onCancel,
  onSent,
}: OfferFormProps) {
  const [amountGhs, setAmountGhs] = useState(defaultAmountGhs);
  const [deadline, setDeadline] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { proposeOrderPrice, loading } = useProposeOrderPrice(order.id);

  const pesewas = Math.round(parseFloat(amountGhs) * 100);
  const isValid = Number.isFinite(pesewas) && pesewas > 0;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!isValid) return;
    setError(null);
    try {
      await proposeOrderPrice({
        orderId: order.id,
        amount: pesewas,
        deadline: deadline
          ? new Date(`${deadline}T00:00:00`).toISOString()
          : undefined,
        message: message.trim() || undefined,
      });
      toast.success("Offer sent");
      onSent();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <Field htmlFor="offer-amount" label="Your price (GHS)" required>
        <Input
          className="h-11"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          placeholder="e.g. 650.00"
          value={amountGhs}
          onChange={(e) => setAmountGhs(e.target.value)}
        />
      </Field>
      <Field
        htmlFor="offer-deadline"
        label="New deadline"
        hint={`Leave empty to keep ${format(new Date(order.deadline), "d MMM yyyy")}.`}
      >
        <Input
          className="h-11"
          type="date"
          min={format(new Date(), "yyyy-MM-dd")}
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </Field>
      <Field htmlFor="offer-message" label="Message">
        <Textarea
          maxLength={MESSAGE_MAX}
          placeholder="Explain your price or date..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </Field>
      {error && (
        <p role="alert" className="text-status-error-fg text-p2">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          type="submit"
          disabled={!isValid}
          loading={loading}
          loadingLabel="Sending..."
          size="lg"
          className="flex-1"
        >
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>
          {cancelLabel}
        </Button>
      </div>
    </form>
  );
}
