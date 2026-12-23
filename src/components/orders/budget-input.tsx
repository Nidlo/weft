"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface BudgetInputProps {
  minGhs: string;
  maxGhs: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  minError?: string;
  maxError?: string;
}

/**
 * Minimum and maximum budget boxes in GHS. The page passes `minError` /
 * `maxError` once the user has tried to submit; an inverted range is
 * flagged here on the Maximum box.
 */
export function BudgetInput({
  minGhs,
  maxGhs,
  onMinChange,
  onMaxChange,
  minError,
  maxError,
}: BudgetInputProps) {
  const minVal = parseFloat(minGhs);
  const maxVal = parseFloat(maxGhs);
  const inverted =
    minGhs && maxGhs && !isNaN(minVal) && !isNaN(maxVal) && minVal > maxVal;

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <p id="budget-range-label" className="text-p1 font-medium">
          Budget range
        </p>
        <span className="text-p2 text-muted-foreground">Mandatory</span>
      </div>
      <div
        role="group"
        aria-labelledby="budget-range-label"
        className="grid gap-4 sm:grid-cols-2"
      >
        <Field
          htmlFor="budget-min"
          label="Minimum"
          required
          prefix="GHS"
          error={minError}
        >
          <Input
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            placeholder="300"
            value={minGhs}
            onChange={(e) => onMinChange(e.target.value)}
            className="h-11 tabular-nums"
          />
        </Field>
        <Field
          htmlFor="budget-max"
          label="Maximum"
          required
          prefix="GHS"
          error={
            maxError ?? (inverted ? "Minimum cannot exceed maximum" : undefined)
          }
        >
          <Input
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            placeholder="500"
            value={maxGhs}
            onChange={(e) => onMaxChange(e.target.value)}
            className="h-11 tabular-nums"
          />
        </Field>
      </div>
    </div>
  );
}
