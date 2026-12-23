import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UnitSegmentedControl } from "@/components/shared/unit-toggle";
import type { MeasurementUnit } from "@/lib/utils/measurement";

interface HeightFieldProps {
  id: string;
  value: string;
  unit: MeasurementUnit;
  onValueChange: (value: string) => void;
  onUnitChange: (unit: MeasurementUnit) => void;
  fromSaved?: boolean;
  hint: React.ReactNode;
}

/**
 * Optional height input for a photo scan: label, cm / in segmented control,
 * the number input with its unit inside, and a hint under it.
 */
export function HeightField({
  id,
  value,
  unit,
  onValueChange,
  onUnitChange,
  fromSaved = false,
  hint,
}: HeightFieldProps) {
  const inches = unit === "inches";

  return (
    <div data-slot="field" className="space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor={id}>Your height</Label>
          <span className="text-p2 text-muted-foreground">Optional</span>
          {fromSaved && <Badge variant="info">Saved · tap to update</Badge>}
        </div>
        <UnitSegmentedControl
          label="Height unit"
          value={unit}
          onChange={onUnitChange}
        />
      </div>
      <div className="relative">
        <Input
          id={id}
          type="number"
          step={inches ? "0.25" : "0.1"}
          min={inches ? "39" : "100"}
          max={inches ? "98" : "250"}
          placeholder={inches ? "e.g. 67" : "e.g. 170"}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          aria-describedby={`${id}-hint`}
          className="h-11 pr-12 tabular-nums"
        />
        <span
          aria-hidden
          className="text-p2 text-muted-foreground pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-semibold"
        >
          {inches ? "in" : "cm"}
        </span>
      </div>
      <p id={`${id}-hint`} className="text-muted-foreground text-p2">
        {hint}
      </p>
    </div>
  );
}
