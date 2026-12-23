"use client";

import { useRef } from "react";

import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/lib/stores/preferences";
import type { MeasurementUnit } from "@/lib/utils/measurement";

const UNITS: { value: MeasurementUnit; label: string; name: string }[] = [
  { value: "cm", label: "cm", name: "centimeters" },
  { value: "inches", label: "in", name: "inches" },
];

interface UnitSegmentedControlProps {
  value: MeasurementUnit;
  onChange: (unit: MeasurementUnit) => void;
  label?: string;
  className?: string;
}

/**
 * Two-segment cm / in picker from the design system. A radiogroup: arrow
 * keys, Home and End move the choice, and only the checked segment is in the
 * tab order.
 */
export function UnitSegmentedControl({
  value,
  onChange,
  label = "Measurement unit",
  className,
}: UnitSegmentedControlProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = UNITS[(index + UNITS.length) % UNITS.length];
    onChange(next.value);
    refs.current[UNITS.indexOf(next)]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: UNITS.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(moves[event.key]);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "border-border bg-card inline-flex shrink-0 rounded-lg border",
        className
      )}
    >
      {UNITS.map((unit, index) => {
        const active = unit.value === value;
        return (
          <button
            key={unit.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${unit.label} (${unit.name})`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(unit.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "text-p1 h-11 min-w-12 px-3 font-semibold transition-colors first:rounded-l-lg last:rounded-r-lg",
              "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {unit.label}
          </button>
        );
      })}
    </div>
  );
}

interface UnitToggleProps {
  className?: string;
  showLabel?: boolean;
}

/** The saved display-unit preference as a segmented cm / in control. */
export function UnitToggle({ className, showLabel = true }: UnitToggleProps) {
  const measurementUnit = usePreferencesStore((s) => s.measurementUnit);
  const setUnit = usePreferencesStore((s) => s.setMeasurementUnit);

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {showLabel && (
        <span className="text-p1 text-muted-foreground" aria-hidden>
          Unit
        </span>
      )}
      <UnitSegmentedControl value={measurementUnit} onChange={setUnit} />
    </div>
  );
}
