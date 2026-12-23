"use client";

import { useMemo, useState } from "react";
import { Percent, Plus, Trash2, Wallet, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GlassCard } from "@/components/ui/glass-card";
import { useSetPaymentSchedule } from "@/lib/hooks/use-orders";
import { formatPesewasShort } from "@/lib/utils/order";
import { cn } from "@/lib/utils";
import {
  PAYMENT_SCHEDULE_STAGES,
  PAYMENT_SCHEDULE_STAGE_LABEL,
  type GqlOrderDetail,
  type GqlPaymentScheduleItem,
  type PaymentScheduleItemInput,
  type PaymentScheduleStage,
} from "@/types/graphql";
import { extractErrorMessage } from "@/lib/graphql/error-code";

interface PaymentScheduleEditorProps {
  order: GqlOrderDetail;
  onSaved?: () => void;
}

type Mode = "percent" | "amount";

interface DraftRow {
  // Local id so we can key + remove rows before they have a DB id. Reused
  // as React key; not sent to the server.
  draftId: string;
  stage: PaymentScheduleStage;
  mode: Mode;
  percent: string;
  amountGhs: string;
}

let draftCounter = 0;
function newDraftId(): string {
  draftCounter += 1;
  return `d${draftCounter}`;
}

function rowFromExisting(item: GqlPaymentScheduleItem): DraftRow {
  return {
    draftId: newDraftId(),
    stage: item.stage,
    mode: item.percentX100 !== null ? "percent" : "amount",
    percent:
      item.percentX100 !== null ? (item.percentX100 / 100).toString() : "",
    amountGhs:
      item.amountPesewas !== null ? (item.amountPesewas / 100).toFixed(2) : "",
  };
}

function resolveRowPesewas(row: DraftRow, confirmedPrice: number): number {
  if (row.mode === "percent") {
    const pct = parseFloat(row.percent);
    if (!Number.isFinite(pct)) return 0;
    return Math.round((confirmedPrice * pct) / 100);
  }
  const ghs = parseFloat(row.amountGhs);
  if (!Number.isFinite(ghs)) return 0;
  return Math.round(ghs * 100);
}

function rowToInput(row: DraftRow): PaymentScheduleItemInput | null {
  if (row.mode === "percent") {
    const pct = parseFloat(row.percent);
    if (!Number.isFinite(pct) || pct <= 0) return null;
    return {
      stage: row.stage,
      percentX100: Math.round(pct * 100),
    };
  }
  const ghs = parseFloat(row.amountGhs);
  if (!Number.isFinite(ghs) || ghs <= 0) return null;
  return { stage: row.stage, amountPesewas: Math.round(ghs * 100) };
}

export function PaymentScheduleEditor({
  order,
  onSaved,
}: PaymentScheduleEditorProps) {
  const confirmedPrice = order.confirmedPrice ?? 0;
  const { setPaymentSchedule, loading, error } = useSetPaymentSchedule(
    order.id
  );
  const [rows, setRows] = useState<DraftRow[]>(() =>
    (order.paymentSchedule ?? []).length > 0
      ? order.paymentSchedule.map(rowFromExisting)
      : defaultDraft()
  );
  const [serverError, setServerError] = useState<string | null>(null);

  const total = useMemo(
    () =>
      rows.reduce(
        (sum, row) => sum + resolveRowPesewas(row, confirmedPrice),
        0
      ),
    [rows, confirmedPrice]
  );

  const remaining = confirmedPrice - total;
  const inBalance = remaining === 0;
  const usedStages = new Set(rows.map((r) => r.stage));

  const addRow = (): void => {
    const nextStage =
      PAYMENT_SCHEDULE_STAGES.find((s) => !usedStages.has(s)) ?? null;
    if (nextStage === null) return;
    setRows((prev) => [
      ...prev,
      {
        draftId: newDraftId(),
        stage: nextStage,
        mode: "percent",
        percent: "",
        amountGhs: "",
      },
    ]);
  };

  const removeRow = (draftId: string): void => {
    setRows((prev) => prev.filter((r) => r.draftId !== draftId));
  };

  const setRow = (draftId: string, patch: Partial<DraftRow>): void => {
    setRows((prev) =>
      prev.map((r) => (r.draftId === draftId ? { ...r, ...patch } : r))
    );
  };

  const presetFull = (): void => {
    setRows([
      {
        draftId: newDraftId(),
        stage: "at_confirmation",
        mode: "percent",
        percent: "100",
        amountGhs: "",
      },
    ]);
  };

  const presetHalfHalf = (): void => {
    setRows([
      {
        draftId: newDraftId(),
        stage: "at_confirmation",
        mode: "percent",
        percent: "50",
        amountGhs: "",
      },
      {
        draftId: newDraftId(),
        stage: "at_delivered",
        mode: "percent",
        percent: "50",
        amountGhs: "",
      },
    ]);
  };

  const onSave = async (): Promise<void> => {
    setServerError(null);
    const items = rows
      .map(rowToInput)
      .filter((r): r is PaymentScheduleItemInput => r !== null);

    try {
      await setPaymentSchedule({ orderId: order.id, items });
      onSaved?.();
    } catch (err) {
      const message = extractErrorMessage(err, "Couldn't save the schedule.");
      setServerError(message);
    }
  };

  const onClearSchedule = async (): Promise<void> => {
    setServerError(null);
    try {
      await setPaymentSchedule({ orderId: order.id, items: [] });
      onSaved?.();
    } catch (err) {
      const message = extractErrorMessage(err, "Couldn't clear the schedule.");
      setServerError(message);
    }
  };

  if (confirmedPrice === 0) {
    return (
      <GlassCard variant="solid" className="p-5">
        <p className="text-muted-foreground text-p1">
          Set a confirmed price on the order first - the schedule needs a total
          to split against.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-3" data-testid="payment-schedule-editor">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="relative after:absolute after:-inset-1.5"
          onClick={presetFull}
        >
          <Zap className="size-3.5" aria-hidden /> Pay in full upfront
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="relative after:absolute after:-inset-1.5"
          onClick={presetHalfHalf}
        >
          <Percent className="size-3.5" aria-hidden /> 50% now · 50% on delivery
        </Button>
      </div>

      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.draftId}>
            <ScheduleRow
              row={row}
              confirmedPrice={confirmedPrice}
              usedStages={usedStages}
              onChange={(patch) => setRow(row.draftId, patch)}
              onRemove={() => removeRow(row.draftId)}
              canRemove={rows.length > 1}
            />
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="relative after:absolute after:-inset-1.5"
          onClick={addRow}
          disabled={rows.length >= PAYMENT_SCHEDULE_STAGES.length}
        >
          <Plus className="size-3.5" aria-hidden /> Add installment
        </Button>
        <RemainingPill remaining={remaining} />
      </div>

      {serverError !== null && (
        <p className="text-status-error-fg text-p1">{serverError}</p>
      )}
      {error && serverError === null && (
        <p className="text-status-error-fg text-p1">
          {extractErrorMessage(error, "Couldn't save the schedule.")}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        {(order.paymentSchedule ?? []).length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="relative after:absolute after:-inset-1.5"
            onClick={onClearSchedule}
            disabled={loading}
            aria-label="Clear schedule and use legacy 50/50 split"
          >
            Clear schedule (use 50/50)
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          onClick={onSave}
          disabled={loading || !inBalance}
          aria-disabled={loading || !inBalance}
        >
          <Wallet className="size-4" aria-hidden />
          {loading ? "Saving..." : "Save schedule"}
        </Button>
      </div>
    </div>
  );
}

interface ScheduleRowProps {
  row: DraftRow;
  confirmedPrice: number;
  usedStages: Set<PaymentScheduleStage>;
  onChange: (patch: Partial<DraftRow>) => void;
  onRemove: () => void;
  canRemove: boolean;
}

function ScheduleRow({
  row,
  confirmedPrice,
  usedStages,
  onChange,
  onRemove,
  canRemove,
}: ScheduleRowProps) {
  const resolved = resolveRowPesewas(row, confirmedPrice);
  const availableStages = PAYMENT_SCHEDULE_STAGES.filter(
    (s) => s === row.stage || !usedStages.has(s)
  );

  return (
    <GlassCard variant="solid" className="p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_140px_auto]">
        <div>
          <Label
            htmlFor={`${row.draftId}-stage`}
            className="text-muted-foreground text-p2 font-medium tracking-wider uppercase"
          >
            Stage
          </Label>
          <Select
            value={row.stage}
            onValueChange={(v) =>
              onChange({ stage: v as PaymentScheduleStage })
            }
          >
            <SelectTrigger
              id={`${row.draftId}-stage`}
              className="mt-1 h-11 w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableStages.map((s) => (
                <SelectItem key={s} value={s}>
                  {PAYMENT_SCHEDULE_STAGE_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <p className="text-muted-foreground text-p2 font-medium tracking-wider uppercase">
            Type
          </p>
          <div
            className="ring-border mt-1 inline-flex items-center rounded-lg ring-1"
            role="radiogroup"
            aria-label={`Value type for ${PAYMENT_SCHEDULE_STAGE_LABEL[row.stage]}`}
          >
            <ToggleButton
              active={row.mode === "percent"}
              onClick={() => onChange({ mode: "percent", amountGhs: "" })}
              label="%"
            />
            <ToggleButton
              active={row.mode === "amount"}
              onClick={() => onChange({ mode: "amount", percent: "" })}
              label="₵"
            />
          </div>
        </div>

        <div>
          <Label
            htmlFor={`${row.draftId}-value`}
            className="text-muted-foreground text-p2 font-medium tracking-wider uppercase"
          >
            {row.mode === "percent" ? "Percent" : "Amount (GHS)"}
          </Label>
          {row.mode === "percent" ? (
            <Input
              id={`${row.draftId}-value`}
              className="mt-1 h-11 text-right tabular-nums"
              type="number"
              inputMode="decimal"
              min={0.01}
              max={100}
              step={0.01}
              value={row.percent}
              placeholder="0"
              onChange={(e) => onChange({ percent: e.target.value })}
            />
          ) : (
            <Input
              id={`${row.draftId}-value`}
              className="mt-1 h-11 text-right tabular-nums"
              type="number"
              inputMode="decimal"
              min={0.01}
              step={0.01}
              value={row.amountGhs}
              placeholder="0.00"
              onChange={(e) => onChange({ amountGhs: e.target.value })}
            />
          )}
          <p className="text-muted-foreground text-p2 mt-1 tabular-nums">
            {formatPesewasShort(resolved)}
          </p>
        </div>

        <div className="flex items-end justify-end">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            onClick={onRemove}
            disabled={!canRemove}
            aria-label="Remove installment"
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}

function ToggleButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={active}
      className={cn(
        "focus-visible:ring-ring text-p1 h-11 min-w-11 px-3 font-semibold transition-colors outline-none focus-visible:ring-2",
        "first:rounded-l-lg last:rounded-r-lg",
        active
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}

function RemainingPill({ remaining }: { remaining: number }) {
  if (remaining === 0) {
    return <Badge variant="success">Adds up exactly</Badge>;
  }
  if (remaining > 0) {
    return (
      <Badge variant="warning">{formatPesewasShort(remaining)} short</Badge>
    );
  }
  return (
    <Badge variant="error">
      {formatPesewasShort(Math.abs(remaining))} over
    </Badge>
  );
}

function defaultDraft(): DraftRow[] {
  return [
    {
      draftId: newDraftId(),
      stage: "at_confirmation",
      mode: "percent",
      percent: "50",
      amountGhs: "",
    },
    {
      draftId: newDraftId(),
      stage: "at_delivered",
      mode: "percent",
      percent: "50",
      amountGhs: "",
    },
  ];
}
