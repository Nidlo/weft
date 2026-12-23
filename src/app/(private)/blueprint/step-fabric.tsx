"use client";

import { useBlueprintStore } from "@/lib/stores/blueprint";
import { useBlueprintOptions } from "@/lib/hooks/use-blueprint-options";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const OPTION = "text-p1 min-h-11";

export function StepFabric() {
  const {
    fabricType,
    fabricTypeOther,
    fabricColour,
    fabricColourHex,
    clientProvidingFabric,
    fabricNotes,
    setField,
  } = useBlueprintStore();
  const { options, loading } = useBlueprintOptions();

  if (loading || !options) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }

  const validHex = /^#[0-9A-Fa-f]{6}$/.test(fabricColourHex);

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        <Select
          value={fabricType}
          onValueChange={(value) => setField("fabricType", value)}
        >
          <Field htmlFor="fabric-type" label="Fabric type" required>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a fabric" />
            </SelectTrigger>
          </Field>
          <SelectContent>
            {options.fabricTypes.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className={OPTION}>
                {opt.label}
              </SelectItem>
            ))}
            <SelectItem value="other" className={OPTION}>
              Other
            </SelectItem>
          </SelectContent>
        </Select>
        {fabricType === "other" && (
          <Field
            htmlFor="fabric-type-other"
            label="Describe the fabric"
            required
          >
            <Input
              className="h-11"
              placeholder="Describe the fabric type..."
              value={fabricTypeOther}
              onChange={(e) => setField("fabricTypeOther", e.target.value)}
              maxLength={100}
            />
          </Field>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field htmlFor="fabric-colour" label="Colour">
          <Input
            placeholder="e.g. Royal blue"
            value={fabricColour}
            onChange={(e) => setField("fabricColour", e.target.value)}
            maxLength={50}
            className="h-11"
          />
        </Field>
        <div className="flex items-end gap-2">
          <Field htmlFor="colour-hex" label="Hex code" className="flex-1">
            <Input
              placeholder="#RRGGBB"
              value={fabricColourHex}
              onChange={(e) => setField("fabricColourHex", e.target.value)}
              maxLength={7}
              className="h-11 tabular-nums"
            />
          </Field>
          {validHex && (
            <div
              className="ring-border size-11 shrink-0 rounded-xl ring-1"
              style={{ backgroundColor: fabricColourHex }}
              aria-label="Colour preview"
              role="img"
            />
          )}
        </div>
      </div>

      <GlassCard
        variant="ghost"
        className="flex min-h-11 items-center justify-between gap-4 p-4"
      >
        <div className="space-y-1">
          <Label
            htmlFor="providing-fabric"
            className="text-p1 cursor-pointer font-medium"
          >
            I will provide the fabric
          </Label>
          <p className="text-p2 text-muted-foreground">
            The designer won&apos;t source fabric for this order.
          </p>
        </div>
        <Switch
          id="providing-fabric"
          checked={clientProvidingFabric}
          onCheckedChange={(checked) =>
            setField("clientProvidingFabric", checked)
          }
        />
      </GlassCard>

      <Field
        htmlFor="fabric-notes"
        label="Fabric notes"
        hint={`${fabricNotes.length}/200 characters`}
      >
        <Textarea
          placeholder="Any specific fabric preferences or notes..."
          value={fabricNotes}
          onChange={(e) => setField("fabricNotes", e.target.value)}
          maxLength={200}
          rows={2}
          className="resize-none"
        />
      </Field>
    </div>
  );
}
