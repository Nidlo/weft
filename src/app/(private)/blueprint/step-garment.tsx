"use client";

import { CircleCheck } from "lucide-react";

import { useBlueprintStore } from "@/lib/stores/blueprint";
import { useBlueprintOptions } from "@/lib/hooks/use-blueprint-options";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  CHIP,
  CHIP_OFF,
  CHIP_ON,
} from "@/app/(private)/onboarding/client/step-interests";

export function StepGarment() {
  const { garmentType, garmentTypeOther, occasion, setField } =
    useBlueprintStore();
  const { options, loading } = useBlueprintOptions();

  if (loading || !options) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div data-tour-id="newOrder.fields" className="space-y-7">
      <div className="space-y-3">
        <GroupLabel id="garment-type-label" required>
          What type of garment?
        </GroupLabel>
        <div
          role="group"
          aria-labelledby="garment-type-label"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        >
          {options.garmentTypes.map((opt) => (
            <SelectableCard
              key={opt.value}
              label={opt.label}
              isSelected={garmentType === opt.value}
              onClick={() => setField("garmentType", opt.value)}
            />
          ))}
          <SelectableCard
            label="Other"
            isSelected={garmentType === "other"}
            onClick={() => setField("garmentType", "other")}
          />
        </div>
        {garmentType === "other" && (
          <Field htmlFor="garment-type-other" label="Garment type" required>
            <Input
              className="h-11"
              placeholder="Describe the garment type..."
              value={garmentTypeOther}
              onChange={(e) => setField("garmentTypeOther", e.target.value)}
              maxLength={100}
            />
          </Field>
        )}
      </div>

      <div className="space-y-3">
        <GroupLabel id="occasion-label" required>
          What&apos;s the occasion?
        </GroupLabel>
        <div
          role="group"
          aria-labelledby="occasion-label"
          className="flex flex-wrap gap-2"
        >
          {options.occasions.map((opt) => (
            <ChipPill
              key={opt.value}
              label={opt.label}
              isActive={occasion === opt.value}
              onClick={() => setField("occasion", opt.value)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface GroupLabelProps {
  id: string;
  required?: boolean;
  children: React.ReactNode;
}

/** Label for a group of choice buttons, with the same Mandatory/Optional marker as `Field`. */
export function GroupLabel({
  id,
  required = false,
  children,
}: GroupLabelProps) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p id={id} className="text-p1 font-medium">
        {children}
      </p>
      <span className="text-p2 text-muted-foreground">
        {required ? "Mandatory" : "Optional"}
      </span>
    </div>
  );
}

interface SelectableCardProps {
  label: string;
  isSelected: boolean;
  onClick: () => void;
}

export function SelectableCard({
  label,
  isSelected,
  onClick,
}: SelectableCardProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={cn(
        "bg-card text-p1 relative flex min-h-14 items-center rounded-xl border p-4 pr-9 text-left font-medium transition-colors",
        "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        isSelected
          ? "border-copper bg-copper/5 shadow-(--shadow-1)"
          : "border-border hover:border-foreground/30"
      )}
    >
      {label}
      {isSelected && (
        <CircleCheck
          className="text-copper absolute top-3 right-3 size-4"
          aria-hidden
        />
      )}
    </button>
  );
}

interface ChipPillProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

export function ChipPill({ label, isActive, onClick }: ChipPillProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(CHIP, isActive ? CHIP_ON : CHIP_OFF)}
    >
      {label}
    </button>
  );
}
