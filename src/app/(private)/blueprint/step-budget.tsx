"use client";

import { useState } from "react";
import { Flame } from "lucide-react";

import { useBlueprintStore } from "@/lib/stores/blueprint";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GroupLabel } from "./step-garment";

const MIN_DEADLINE_DAYS = 3;
const RUSH_THRESHOLD_DAYS = 7;

function getMinDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + MIN_DEADLINE_DAYS);
  return d.toISOString().split("T")[0];
}

function getDaysFromNow(dateStr: string): number {
  if (!dateStr) return 0;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function StepBudget() {
  const { budgetMin, budgetMax, deadline, notes, setField } =
    useBlueprintStore();
  const [touched, setTouched] = useState({ min: false, max: false });

  const daysFromNow = getDaysFromNow(deadline);
  const isRush =
    deadline && daysFromNow > 0 && daysFromNow < RUSH_THRESHOLD_DAYS;
  const isInverted =
    budgetMin && budgetMax && Number(budgetMax) < Number(budgetMin);

  const minError =
    touched.min && !budgetMin ? "Enter a minimum budget." : undefined;
  const maxError =
    touched.max && !budgetMax
      ? "Enter a maximum budget."
      : isInverted
        ? "Maximum must be at least the minimum."
        : undefined;

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <GroupLabel id="budget-range-label" required>
          Budget range
        </GroupLabel>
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
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="200"
              value={budgetMin}
              onChange={(e) => setField("budgetMin", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, min: true }))}
              className="h-11 tabular-nums"
            />
          </Field>
          <Field
            htmlFor="budget-max"
            label="Maximum"
            required
            prefix="GHS"
            error={maxError}
          >
            <Input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="500"
              value={budgetMax}
              onChange={(e) => setField("budgetMax", e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, max: true }))}
              className="h-11 tabular-nums"
            />
          </Field>
        </div>
      </div>

      <div className="space-y-2">
        <Field
          htmlFor="deadline"
          label="Deadline"
          required
          hint={`Minimum ${MIN_DEADLINE_DAYS} days from today. Orders under ${RUSH_THRESHOLD_DAYS} days are marked as rush.`}
        >
          <Input
            type="date"
            min={getMinDate()}
            value={deadline}
            onChange={(e) => setField("deadline", e.target.value)}
            className="h-11 tabular-nums"
          />
        </Field>
        {deadline && daysFromNow > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-p1 text-muted-foreground tabular-nums">
              <span className="text-foreground font-semibold">
                {daysFromNow}
              </span>{" "}
              day{daysFromNow !== 1 ? "s" : ""} from now
            </span>
            {isRush && (
              <Badge variant="warning">
                <Flame aria-hidden />
                Rush order
              </Badge>
            )}
          </div>
        )}
      </div>

      <Field
        htmlFor="notes"
        label="Additional notes"
        hint={`${notes.length}/500 characters`}
      >
        <Textarea
          placeholder="Any other details for the designer..."
          value={notes}
          onChange={(e) => setField("notes", e.target.value)}
          maxLength={500}
          rows={3}
          className="resize-none"
        />
      </Field>
    </div>
  );
}
