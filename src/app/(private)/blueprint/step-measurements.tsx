"use client";

import { Camera, CircleCheck, FileText, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { useBlueprintStore } from "@/lib/stores/blueprint";
import {
  useMeasurements,
  useCreateMeasurement,
} from "@/lib/hooks/use-measurements";
import { useClientMeasurements } from "@/lib/hooks/use-orders";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import { MeasurementSummary } from "@/components/shared/measurement-summary";
import { ManualForm } from "@/app/(private)/measurements/manual-form";
import { AiFlow } from "@/app/(private)/measurements/ai-flow";
import { cn } from "@/lib/utils";
import { GroupLabel } from "./step-garment";
import type { MeasurementData } from "@/types/graphql";

type Source = "saved_profile" | "manual" | "ai_photo";

const CARD =
  "bg-card relative w-full rounded-xl border p-4 pr-9 text-left transition-colors focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
const CARD_ON = "border-copper bg-copper/5 shadow-(--shadow-1)";
const CARD_OFF = "border-border hover:border-foreground/30";

const SOURCE_TILES: {
  value: Source;
  label: string;
  description: string;
  icon: typeof FileText;
}[] = [
  {
    value: "saved_profile",
    label: "Saved profile",
    description: "Pick from your Body Vault",
    icon: FileText,
  },
  {
    value: "manual",
    label: "Enter manually",
    description: "Type in your measurements",
    icon: Sparkles,
  },
  {
    value: "ai_photo",
    label: "Fitscan AI",
    description: "Extract from a photo",
    icon: Camera,
  },
];

interface StepMeasurementsProps {
  /**
   * When set, the wizard is a designer pitching to this client - so we
   * surface the CLIENT's saved measurements (and the create/AI paths
   * write under them too once the backend exposes that). When null, the
   * wizard is a client building their own order and we read the actor's
   * own profile via useMeasurements().
   */
  clientId?: string | null;
}

export function StepMeasurements({ clientId }: StepMeasurementsProps) {
  const { measurementSource, measurementId, setField } = useBlueprintStore();
  const ownMeasurements = useMeasurements();
  const clientMeasurements = useClientMeasurements(clientId ?? null);
  const pitching = Boolean(clientId);
  const measurements = pitching
    ? clientMeasurements.measurements
    : ownMeasurements.measurements;
  const loading = pitching
    ? clientMeasurements.loading
    : ownMeasurements.loading;
  const refetch = pitching
    ? clientMeasurements.refetch
    : ownMeasurements.refetch;
  const { createMeasurement, loading: creating } = useCreateMeasurement();

  const handleSaveNew = async (
    label: string,
    unit: string,
    data: MeasurementData,
    source: string,
    scanJobId?: string | null
  ) => {
    try {
      const result = await createMeasurement({
        label,
        unit,
        data,
        source,
        scanJobId: scanJobId ?? undefined,
      });
      if (result) {
        setField("measurementId", result.id);
        setField("measurementSource", "saved_profile");
        refetch();
        toast.success("Measurement profile saved!");
      }
    } catch {
      toast.error("Failed to save measurement profile.");
    }
  };

  if (loading) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }

  // If a source flow is active, render that flow
  if (measurementSource === "manual") {
    return (
      <ManualForm
        onSave={(label, unit, data) =>
          handleSaveNew(label, unit, data, "manual")
        }
        saving={creating}
        onCancel={() => setField("measurementSource", "")}
      />
    );
  }

  if (measurementSource === "ai_photo") {
    return (
      <AiFlow
        onComplete={(label, unit, data, _landmarks, scanJobId) =>
          handleSaveNew(label, unit, data, "ai_photo", scanJobId)
        }
        saving={creating}
        onCancel={() => setField("measurementSource", "")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <GroupLabel id="measurement-source-label" required>
        How would you like to provide measurements?
      </GroupLabel>

      {pitching && (
        <p className="text-p2 text-muted-foreground">
          You are pitching to a client. Pick from their saved measurement
          profiles. They can add new measurements (Manual / Fitscan) from their
          own Body Vault and you will see them here on the next visit.
        </p>
      )}

      <div
        role="group"
        aria-labelledby="measurement-source-label"
        className="grid gap-3 sm:grid-cols-3"
      >
        {SOURCE_TILES.map((tile) => {
          // Pitch mode hides Manual + Fitscan because createMeasurement
          // writes under the actor, not the counterparty. Adding those
          // tiles in pitch mode would silently file the client's
          // measurements onto the designer's own Body Vault.
          if (pitching && tile.value !== "saved_profile") return null;
          const Icon = tile.icon;
          const isActive = measurementSource === tile.value;
          const isDisabled =
            tile.value === "saved_profile" && measurements.length === 0;
          return (
            <button
              key={tile.value}
              type="button"
              disabled={isDisabled}
              aria-pressed={isActive}
              onClick={() => setField("measurementSource", tile.value)}
              className={cn(
                CARD,
                "min-h-14",
                isActive ? CARD_ON : CARD_OFF,
                isDisabled && "cursor-not-allowed opacity-50"
              )}
            >
              {isActive && (
                <CircleCheck
                  className="text-copper absolute top-3 right-3 size-4"
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg ring-1 transition-colors",
                  isActive
                    ? "bg-foreground text-background ring-transparent"
                    : "bg-secondary text-foreground ring-border"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <p className="text-p1 mt-3 font-medium">{tile.label}</p>
              <p className="text-p2 text-muted-foreground mt-0.5">
                {tile.value === "saved_profile" && measurements.length > 0
                  ? `${measurements.length} profile${measurements.length > 1 ? "s" : ""} saved`
                  : tile.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Saved-profile selector */}
      {measurementSource === "saved_profile" && measurements.length > 0 && (
        <div className="space-y-2">
          <GroupLabel id="pick-profile-label" required>
            Pick a profile
          </GroupLabel>
          <div
            role="group"
            aria-labelledby="pick-profile-label"
            className="space-y-2"
          >
            {measurements.map((m) => {
              const isPicked = measurementId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => setField("measurementId", m.id)}
                  className={cn(
                    CARD,
                    "block min-h-14",
                    isPicked ? CARD_ON : CARD_OFF
                  )}
                >
                  {isPicked && (
                    <CircleCheck
                      className="text-copper absolute top-3 right-3 size-4"
                      aria-hidden
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-p1 font-medium">{m.label}</span>
                    {m.isDefault && <Badge variant="info">Default</Badge>}
                    <Badge variant="neutral" bordered>
                      {m.source === "ai_photo" ? "Fitscan AI" : m.source}
                    </Badge>
                  </div>
                  {isPicked && (
                    <GlassCard variant="ghost" className="mt-3 p-3">
                      <MeasurementSummary
                        dataMm={m.dataMm}
                        manualOverridesMm={m.manualOverridesMm}
                        aiBaselineMm={m.aiBaselineMm}
                        compact
                      />
                    </GlassCard>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
