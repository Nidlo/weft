"use client";

import { useState } from "react";
import { Banknote, Check, X, Plus, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useRecordExternalPayment,
  useConfirmExternalPayment,
  useRejectExternalPayment,
} from "@/lib/hooks/use-external-payments";
import { formatPesewas, type OrderStatusTone } from "@/lib/utils/order";
import type {
  GqlExternalPayment,
  ExternalPaymentMethodValue,
} from "@/types/graphql";

const METHOD_OPTIONS: {
  value: ExternalPaymentMethodValue;
  label: string;
}[] = [
  { value: "cash", label: "Cash" },
  { value: "direct_momo", label: "Direct MoMo Transfer" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
];

const STATUS_TONE: Record<string, OrderStatusTone> = {
  pending: "warning",
  confirmed: "success",
  rejected: "error",
};

interface ExternalPaymentSectionProps {
  orderId: string;
  externalPayments: GqlExternalPayment[];
  isClient: boolean;
  isDesigner: boolean;
}

export function ExternalPaymentSection({
  orderId,
  externalPayments,
  isClient,
  isDesigner,
}: ExternalPaymentSectionProps) {
  const { record, loading: recording } = useRecordExternalPayment(orderId);
  const { confirm, loading: confirming } = useConfirmExternalPayment(orderId);
  const { reject, loading: rejecting } = useRejectExternalPayment(orderId);

  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ExternalPaymentMethodValue>("cash");
  const [paidAt, setPaidAt] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const handleRecord = async () => {
    const amountPesewas = Math.round(parseFloat(amount) * 100);
    if (isNaN(amountPesewas) || amountPesewas <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    try {
      await record({
        orderId,
        amount: amountPesewas,
        method,
        paidAt,
        notes: notes || undefined,
      });
      toast.success("External payment recorded");
      setShowForm(false);
      setAmount("");
      setNotes("");
    } catch {
      toast.error("Failed to record payment");
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await confirm(id);
      toast.success("Payment confirmed");
    } catch {
      toast.error("Failed to confirm payment");
    }
  };

  const handleReject = async () => {
    if (!rejectId) return;
    try {
      await reject(rejectId, rejectReason || undefined);
      toast.success("Payment rejected");
      setRejectId(null);
      setRejectReason("");
    } catch {
      toast.error("Failed to reject payment");
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-display text-h4 flex items-center gap-2">
          <Banknote className="size-4" aria-hidden />
          Offline Payments
        </CardTitle>
        {!showForm && (
          <Button
            variant="outline"
            size="sm"
            className="relative after:absolute after:-inset-1.5"
            onClick={() => setShowForm(true)}
          >
            <Plus className="mr-1 size-3" aria-hidden />
            Record
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Record Form (Client) */}
        {showForm && (
          <div className="bg-muted/30 space-y-4 rounded-xl border p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field htmlFor="external-amount" label="Amount (GHS)" required>
                <Input
                  className="h-11"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </Field>
              <Select
                value={method}
                onValueChange={(v) =>
                  setMethod(v as ExternalPaymentMethodValue)
                }
              >
                <Field htmlFor="external-method" label="Method" required>
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                </Field>
                <SelectContent>
                  {METHOD_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Field htmlFor="external-paid-at" label="Date Paid" required>
              <Input
                className="focus-within:border-primary focus-within:ring-ring/40 h-11 focus-within:ring-2"
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
              />
            </Field>
            <Field htmlFor="external-notes" label="Notes">
              <Textarea
                placeholder="E.g. Paid cash at the shop"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="lg"
                className="flex-1"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button
                size="lg"
                className="flex-1"
                onClick={handleRecord}
                loading={recording}
                loadingLabel="Recording..."
              >
                Record Payment
              </Button>
            </div>
          </div>
        )}

        {/* Payment List */}
        {externalPayments.length === 0 && !showForm ? (
          <p className="text-muted-foreground text-p1">
            No offline payments recorded.
          </p>
        ) : (
          externalPayments.map((ep) => {
            const tone = STATUS_TONE[ep.status] ?? STATUS_TONE.pending;

            return (
              <div key={ep.id} className="space-y-2 rounded-xl border p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-p1 font-medium">
                      {formatPesewas(ep.amount)}
                    </p>
                    <p className="text-muted-foreground text-p2">
                      {ep.methodLabel} &middot;{" "}
                      {new Date(ep.paidAt).toLocaleDateString("en-GH", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <Badge variant={tone}>{ep.statusLabel}</Badge>
                </div>

                {ep.notes && (
                  <p className="text-muted-foreground text-p2">{ep.notes}</p>
                )}

                {ep.proofImages && ep.proofImages.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {ep.proofImages.map((img, i) => (
                      <a
                        key={i}
                        href={img.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-status-info-fg hover:bg-status-info-soft focus-visible:ring-ring text-p2 relative flex items-center gap-1 rounded-lg border px-2.5 py-1.5 outline-none after:absolute after:-inset-1.5 focus-visible:ring-2"
                      >
                        <ImageIcon className="size-3" aria-hidden />
                        Proof {i + 1}
                      </a>
                    ))}
                  </div>
                )}

                {ep.rejectionReason && (
                  <p className="text-status-error-fg text-p2">
                    Reason: {ep.rejectionReason}
                  </p>
                )}

                {/* Designer actions */}
                {isDesigner && ep.status === "pending" && (
                  <div className="flex gap-3 pt-1">
                    {rejectId === ep.id ? (
                      <div className="w-full space-y-2">
                        <Field
                          htmlFor={`reject-reason-${ep.id}`}
                          label="Reason for rejection"
                        >
                          <Input
                            className="h-11"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                          />
                        </Field>
                        <div className="flex gap-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="relative flex-1 after:absolute after:-inset-1.5"
                            onClick={() => setRejectId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="relative flex-1 after:absolute after:-inset-1.5"
                            onClick={handleReject}
                            loading={rejecting}
                            loadingLabel="Rejecting..."
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="relative flex-1 after:absolute after:-inset-1.5"
                          onClick={() => handleConfirm(ep.id)}
                          loading={confirming}
                          loadingLabel="Confirming..."
                        >
                          <Check className="mr-1 size-3" aria-hidden />
                          Confirm
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="relative flex-1 after:absolute after:-inset-1.5"
                          onClick={() => setRejectId(ep.id)}
                        >
                          <X className="mr-1 size-3" aria-hidden />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
