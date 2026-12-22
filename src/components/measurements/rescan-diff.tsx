"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Minus, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  FIELD_LABELS,
  SECTION_LABELS,
} from "@/components/shared/measurement-summary";
import { usePreferencesStore } from "@/lib/stores/preferences";
import {
  classifyRescanDelta,
  formatMeasurement,
  unitLabel,
  type MeasurementUnit,
  type RescanTier,
} from "@/lib/utils/measurement";
import { cn } from "@/lib/utils";
import type { MeasurementMmData } from "@/types/graphql";

interface RescanDiffProps {
  /** Current canonical mm payload - what the profile is now. */
  baselineMm: MeasurementMmData;
  /** Newly proposed mm payload - typically derived from a fresh AI scan, then converted. */
  proposedMm: MeasurementMmData;
  /** Called with the section/field pairs the user has confirmed. Auto-tier rows always apply, reject-tier never. */
  onApply: (
    confirmedFields: Array<{ section: string; field: string }>
  ) => Promise<void> | void;
  applying?: boolean;
  onCancel?: () => void;
}

interface FieldRow {
  section: string;
  field: string;
  baselineMm: number | null;
  proposedMm: number | null;
  tier: RescanTier;
}

function readField(
  payload: MeasurementMmData | null | undefined,
  section: string,
  field: string
): number | null {
  if (!payload) return null;
  const sec = (payload as Record<string, Record<string, number | null>>)[
    section
  ];
  const v = sec?.[field];
  return v === undefined ? null : v;
}

function buildRows(
  baselineMm: MeasurementMmData,
  proposedMm: MeasurementMmData
): FieldRow[] {
  const rows: FieldRow[] = [];
  for (const [section, fields] of Object.entries(FIELD_LABELS)) {
    for (const field of Object.keys(fields)) {
      const base = readField(baselineMm, section, field);
      const prop = readField(proposedMm, section, field);
      if (base === prop) continue; // Unchanged - skip
      rows.push({
        section,
        field,
        baselineMm: base,
        proposedMm: prop,
        tier: classifyRescanDelta(base, prop),
      });
    }
  }
  return rows;
}

function tierBadge(tier: RescanTier, displayUnit: MeasurementUnit) {
  switch (tier) {
    case "auto":
      return (
        <Badge variant="success">
          <Check className="size-3" aria-hidden />
          Auto-applied
        </Badge>
      );
    case "prompt":
      return <Badge variant="warning">Confirm</Badge>;
    case "reject":
      return (
        <Badge
          variant="error"
          title={`Change is too large to trust automatically - likely an AI error. Re-scan or edit manually. (>= 2 ${unitLabel(displayUnit)})`}
        >
          <X className="size-3" aria-hidden />
          Rejected
        </Badge>
      );
  }
}

function deltaIcon(delta: number | null) {
  if (delta === null) return null;
  if (delta > 0)
    return <Plus className="text-status-success-fg size-3" aria-hidden />;
  if (delta < 0)
    return <Minus className="text-status-error-fg size-3" aria-hidden />;
  return null;
}

export function RescanDiff({
  baselineMm,
  proposedMm,
  onApply,
  applying = false,
  onCancel,
}: RescanDiffProps) {
  const displayUnit = usePreferencesStore((s) => s.measurementUnit);
  const rows = useMemo(
    () => buildRows(baselineMm, proposedMm),
    [baselineMm, proposedMm]
  );

  // Confirmed prompt-tier fields keyed by `${section}.${field}`.
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});

  const promptRows = rows.filter((r) => r.tier === "prompt");
  const autoRows = rows.filter((r) => r.tier === "auto");
  const rejectRows = rows.filter((r) => r.tier === "reject");

  const noChanges = rows.length === 0;

  const handleApply = async () => {
    const confirmedFields = promptRows
      .filter((r) => confirmed[`${r.section}.${r.field}`])
      .map((r) => ({ section: r.section, field: r.field }));
    await onApply(confirmedFields);
  };

  const toggleConfirm = (section: string, field: string) => {
    const key = `${section}.${field}`;
    setConfirmed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (noChanges) {
    return (
      <div className="space-y-4">
        <div className="border-border bg-card rounded-xl border p-6 text-center">
          <p className="text-display text-h4 font-semibold tracking-tight">
            No changes detected.
          </p>
          <p className="text-muted-foreground text-p3 mt-1">
            The new scan matches your saved measurements within tolerance.
          </p>
        </div>
        <div className="flex justify-end gap-3">
          {onCancel && (
            <Button variant="outline" size="lg" onClick={onCancel}>
              Done
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
          Re-scan diff
        </p>
        <h2 className="text-display text-h2 leading-tight font-semibold tracking-tight">
          Review your changes
        </h2>
        <p className="text-muted-foreground text-p1">
          {autoRows.length > 0 && `${autoRows.length} auto-applied · `}
          {promptRows.length > 0 && `${promptRows.length} need confirm · `}
          {rejectRows.length > 0 && `${rejectRows.length} rejected · `}
          <span className="tabular-nums">{rows.length} total</span>
        </p>
      </div>

      {/* Sprint 36 mobile-overflow fix - the 7-column table is wider than
          a phone viewport. The outer wrapper was `overflow-hidden` which
          clipped everything past column 3 with no way to reach it.
          `overflow-x-auto` + `min-w-[640px]` on the table gives a
          horizontal scroll on small screens while still fitting the
          whole table on tablet / desktop. */}
      <div className="border-border bg-card overflow-x-auto rounded-xl border">
        <table className="text-p1 w-full min-w-[640px]">
          <thead className="border-border bg-card/80 border-b">
            <tr className="text-muted-foreground text-p2 font-semibold tracking-[0.14em] uppercase">
              <th className="px-4 py-2.5 text-left">Field</th>
              <th className="px-4 py-2.5 text-right">Baseline</th>
              <th className="px-4 py-2.5"></th>
              <th className="px-4 py-2.5 text-right">New</th>
              <th className="px-4 py-2.5 text-right">Δ</th>
              <th className="px-4 py-2.5 text-center">Status</th>
              <th className="px-4 py-2.5 text-center">Confirm</th>
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {rows.map((row) => {
              const labelGroup =
                FIELD_LABELS[row.section as keyof typeof FIELD_LABELS];
              const fieldLabel =
                (labelGroup as Record<string, string>)?.[row.field] ??
                row.field;
              const sectionLabel =
                (SECTION_LABELS as Record<string, string>)[row.section] ??
                row.section;
              const delta =
                row.baselineMm !== null && row.proposedMm !== null
                  ? row.proposedMm - row.baselineMm
                  : null;
              const key = `${row.section}.${row.field}`;
              return (
                <tr
                  key={key}
                  className={cn(
                    "transition-colors",
                    row.tier === "reject" && "bg-status-error/5"
                  )}
                >
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{fieldLabel}</div>
                    <div className="text-muted-foreground text-p4 tracking-wider uppercase">
                      {sectionLabel}
                    </div>
                  </td>
                  <td className="text-muted-foreground px-4 py-2.5 text-right tabular-nums">
                    {formatMeasurement(row.baselineMm, "mm", displayUnit)}
                  </td>
                  <td className="text-muted-foreground px-4 py-2.5 text-center">
                    <ArrowRight className="mx-auto size-3" aria-hidden />
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                    {formatMeasurement(row.proposedMm, "mm", displayUnit)}
                  </td>
                  <td className="text-p2 px-4 py-2.5 text-right tabular-nums">
                    {delta !== null && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5",
                          delta > 0 && "text-status-success-fg",
                          delta < 0 && "text-status-error-fg"
                        )}
                      >
                        {deltaIcon(delta)}
                        {formatMeasurement(Math.abs(delta), "mm", displayUnit, {
                          withUnit: false,
                        })}{" "}
                        {unitLabel(displayUnit)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {tierBadge(row.tier, displayUnit)}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {row.tier === "prompt" ? (
                      <Checkbox
                        checked={!!confirmed[key]}
                        onCheckedChange={() =>
                          toggleConfirm(row.section, row.field)
                        }
                        aria-label={`Confirm ${fieldLabel} change`}
                        className="relative after:absolute after:-inset-3.5"
                      />
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rejectRows.length > 0 && (
        <p className="text-status-error-fg text-p2">
          Rejected fields will not apply - the change is too large for the AI to
          be trustworthy. Try a clearer photo or edit those fields manually.
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        {onCancel && (
          <Button
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={applying}
          >
            Cancel
          </Button>
        )}
        <Button
          size="lg"
          onClick={handleApply}
          loading={applying}
          loadingLabel="Applying..."
        >
          {promptRows.length > 0
            ? "Apply confirmed changes"
            : "Apply auto changes"}
        </Button>
      </div>

      {/* Hidden helper for screen readers in case the visual badges aren't read */}
      <Label className="sr-only" id="rescan-help">
        Tier badges in this table indicate which changes apply automatically,
        which need your confirmation, and which the system refuses because the
        change exceeds the trust threshold.
      </Label>
    </div>
  );
}
