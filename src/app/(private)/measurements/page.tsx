"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Camera,
  Pencil,
  Plus,
  Ruler,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import {
  useMeasurements,
  useCreateMeasurement,
  useUpdateMeasurement,
  useDeleteMeasurement,
  useSetDefaultMeasurement,
  useResetMeasurementField,
} from "@/lib/hooks/use-measurements";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { MeasurementSummary } from "@/components/shared/measurement-summary";
import { LandmarkOverlay } from "@/components/measurements/landmark-overlay";
import { UnitToggle } from "@/components/shared/unit-toggle";
import { ManualForm } from "./manual-form";
import { AiFlow } from "./ai-flow";
import { RescanFlow } from "./rescan-flow";
import { usePreferencesStore } from "@/lib/stores/preferences";
import { convertMeasurementData } from "@/lib/utils/measurement";
import type {
  GqlMeasurement,
  Landmarks,
  MeasurementData,
} from "@/types/graphql";

type ViewMode = "list" | "manual" | "ai" | "edit" | "rescan";

const SOURCE_LABEL: Record<string, string> = {
  manual: "Manual",
  ai_photo: "Fitscan AI",
};

export default function MeasurementsPage() {
  const { user, isReady } = useAuthGuard();
  const { measurements, loading, refetch } = useMeasurements();
  const { createMeasurement, loading: creating } = useCreateMeasurement();
  const { updateMeasurement, loading: updating } = useUpdateMeasurement();
  const { deleteMeasurement } = useDeleteMeasurement();
  const { setDefaultMeasurement } = useSetDefaultMeasurement();
  const { resetMeasurementField } = useResetMeasurementField();

  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  // Sprint 36 - landmarks the user has dragged in the edit view since
  // opening it. null while the view is closed or untouched; an object
  // means "user has corrected; send these on save".
  const [editingLandmarks, setEditingLandmarks] = useState<Landmarks | null>(
    null
  );
  const preferredUnit = usePreferencesStore((s) => s.measurementUnit);

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl space-y-6">
          <div>
            <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
              Fit
            </p>
            <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
              Body Vault
            </h1>
          </div>
          <Skeleton className="h-5 w-72 max-w-full" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  const handleCreateManual = async (
    label: string,
    unit: string,
    data: MeasurementData
  ) => {
    try {
      await createMeasurement({ label, unit, data, source: "manual" });
      toast.success("Measurement profile saved!");
      setViewMode("list");
      refetch();
    } catch {
      toast.error("Failed to save measurement profile.");
    }
  };

  const handleCreateAi = async (
    label: string,
    unit: string,
    data: MeasurementData,
    landmarks: Landmarks | null,
    scanJobId: string | null
  ) => {
    try {
      await createMeasurement({
        label,
        unit,
        data,
        landmarks: landmarks ?? undefined,
        scanJobId: scanJobId ?? undefined,
      });
      toast.success("AI measurement profile saved!");
      setViewMode("list");
      refetch();
    } catch {
      toast.error("Failed to save measurement profile.");
    }
  };

  const handleUpdate = async (
    label: string,
    unit: string,
    data: MeasurementData
  ) => {
    if (!editingId) return;
    try {
      await updateMeasurement(editingId, {
        label,
        unit,
        data,
        // Forward edited landmarks only when the user actually dragged
        // something. Omitting (undefined) preserves the row's existing
        // landmarks_normalized; sending the unchanged map would still
        // work but creates noisy snapshots downstream.
        ...(editingLandmarks !== null ? { landmarks: editingLandmarks } : {}),
      });
      toast.success("Measurement profile updated!");
      setEditingId(null);
      setEditingLandmarks(null);
      setViewMode("list");
      refetch();
    } catch {
      toast.error("Failed to update measurement profile.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMeasurement(id);
      toast.success("Measurement profile deleted.");
      refetch();
    } catch {
      toast.error("Failed to delete measurement profile.");
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultMeasurement(id);
      toast.success("Default measurement updated.");
      refetch();
    } catch {
      toast.error("Failed to set default measurement.");
    }
  };

  const handleResetField = async (
    measurementId: string,
    section: string,
    field: string
  ) => {
    try {
      await resetMeasurementField(measurementId, section, field);
      toast.success("Reset to AI baseline.");
      refetch();
    } catch {
      toast.error("Couldn't reset that field. Try again.");
    }
  };

  const editingMeasurement = editingId
    ? measurements.find((m) => m.id === editingId)
    : null;
  const inSubFlow = viewMode !== "list";

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-7">
        {inSubFlow ? (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setViewMode("list");
            }}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p1 relative inline-flex min-h-11 items-center gap-1.5 rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to Body Vault
          </button>
        ) : null}

        {!inSubFlow && (
          <header
            data-tour-id="measurements.header"
            className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
                Fit
              </p>
              <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
                Body Vault
              </h1>
              <p className="text-muted-foreground text-p3 mt-2">
                Save measurement profiles so designers can fit you faster on
                every order.
              </p>
              <Badge variant="neutral" bordered className="mt-3">
                <Ruler className="text-copper size-3" aria-hidden />
                <span className="text-foreground tabular-nums">
                  {measurements.length}
                </span>
                <span>/ 10 profiles</span>
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <UnitToggle showLabel={false} />
              {measurements.length < 10 && (
                <>
                  <Button
                    data-tour-id="measurements.scan"
                    variant="outline"
                    size="lg"
                    className="gap-1.5"
                    onClick={() => setViewMode("ai")}
                  >
                    <Camera className="size-4" aria-hidden />
                    Fitscan AI
                  </Button>
                  <Button
                    data-tour-id="measurements.add"
                    size="lg"
                    className="gap-1.5"
                    onClick={() => setViewMode("manual")}
                  >
                    <Plus className="size-4" aria-hidden />
                    Add manual
                  </Button>
                </>
              )}
            </div>
          </header>
        )}

        {viewMode === "manual" && (
          <ManualForm
            onSave={handleCreateManual}
            saving={creating}
            onCancel={() => setViewMode("list")}
          />
        )}

        {viewMode === "ai" && (
          <AiFlow
            onComplete={handleCreateAi}
            saving={creating}
            onCancel={() => setViewMode("list")}
          />
        )}

        {viewMode === "edit" &&
          editingMeasurement &&
          (() => {
            // Storage is canonical mm post-S1c. Convert into the user's
            // preferred unit for the form's number inputs so the values
            // round cleanly to 1 decimal.
            const formInitialData = convertMeasurementData(
              editingMeasurement.dataMm,
              "mm",
              preferredUnit
            ) as MeasurementData;
            // Sprint 36 - when the user opened the edit view we keep the
            // saved landmark map as the starting state; drag callbacks
            // overwrite it via `setEditingLandmarks`. Reading directly
            // from `editingMeasurement.landmarksNormalized` for the
            // photo render works while the user hasn't dragged anything;
            // once they drag, the overlay re-renders from the local
            // `editingLandmarks` state so dots track the pointer.
            const overlayLandmarks =
              editingLandmarks ??
              editingMeasurement.landmarksNormalized ??
              null;
            return (
              <div className="space-y-7">
                {editingMeasurement.photoUrl && overlayLandmarks && (
                  <LandmarkOverlay
                    photo={editingMeasurement.photoUrl}
                    landmarks={overlayLandmarks}
                    editable
                    onLandmarksChange={setEditingLandmarks}
                  />
                )}
                <ManualForm
                  initialLabel={editingMeasurement.label}
                  initialUnit={preferredUnit}
                  initialData={formInitialData}
                  onSave={handleUpdate}
                  saving={updating}
                  onCancel={() => {
                    setEditingId(null);
                    setEditingLandmarks(null);
                    setViewMode("list");
                  }}
                />
              </div>
            );
          })()}

        {viewMode === "rescan" && editingMeasurement && (
          <RescanFlow
            measurement={editingMeasurement}
            onComplete={() => {
              setEditingId(null);
              setViewMode("list");
              refetch();
            }}
            onCancel={() => {
              setEditingId(null);
              setViewMode("list");
            }}
          />
        )}

        {viewMode === "list" && (
          <div className="space-y-4">
            {loading && (
              <>
                <Skeleton className="h-32 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </>
            )}

            {!loading && measurements.length === 0 && (
              <GlassCard
                variant="solid"
                className="flex flex-col items-center py-16 text-center"
              >
                <span className="bg-secondary text-foreground flex size-16 items-center justify-center rounded-xl">
                  <Sparkles className="text-copper size-7" aria-hidden />
                </span>
                <h2 className="text-display text-h3 mt-5 font-semibold tracking-tight">
                  No measurement profiles yet.
                </h2>
                <p className="text-muted-foreground text-p3 mx-auto mt-2 max-w-sm">
                  Add your first profile so designers know exactly how to cut
                  your garments.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    variant="outline"
                    size="lg"
                    className="gap-1.5"
                    onClick={() => setViewMode("ai")}
                  >
                    <Camera className="size-4" aria-hidden />
                    Try Fitscan AI
                  </Button>
                  <Button
                    size="lg"
                    className="gap-1.5"
                    onClick={() => setViewMode("manual")}
                  >
                    <Plus className="size-4" aria-hidden />
                    Add manual
                  </Button>
                </div>
              </GlassCard>
            )}

            {measurements.map((m: GqlMeasurement) => (
              <GlassCard
                key={m.id}
                variant="solid"
                className="space-y-4 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-display text-h4 font-semibold tracking-tight">
                        {m.label}
                      </h2>
                      {m.isDefault && (
                        <Badge variant="info">
                          <Star className="size-3 fill-current" aria-hidden />
                          Default
                        </Badge>
                      )}
                      <Badge variant="neutral" bordered>
                        {m.source === "ai_photo" && (
                          <Sparkles
                            className="text-copper size-3"
                            aria-hidden
                          />
                        )}
                        {SOURCE_LABEL[m.source] ?? m.source}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-p2 mt-1 tabular-nums">
                      Saved{" "}
                      {new Date(m.createdAt).toLocaleDateString("en-GH", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                <MeasurementSummary
                  dataMm={m.dataMm}
                  manualOverridesMm={m.manualOverridesMm}
                  aiBaselineMm={m.aiBaselineMm}
                  compact
                  onResetField={(section, field) =>
                    handleResetField(m.id, section, field)
                  }
                />

                {/* S2.5c - saved photo + landmark overlay (read-only) on
                    revisits. Renders only when both the ImageKit URL and
                    the corrected landmark coordinates are present. */}
                {m.photoUrl && m.landmarksNormalized && (
                  <LandmarkOverlay
                    photo={m.photoUrl}
                    landmarks={m.landmarksNormalized}
                    className="mt-3 max-w-[240px]"
                  />
                )}

                <div className="border-border/60 flex flex-wrap gap-3 border-t pt-3">
                  {!m.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-foreground relative gap-1.5 after:absolute after:-inset-1.5"
                      onClick={() => handleSetDefault(m.id)}
                    >
                      <Star className="size-3.5" aria-hidden />
                      Set default
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-foreground relative gap-1.5 after:absolute after:-inset-1.5"
                    onClick={() => {
                      setEditingId(m.id);
                      setViewMode("edit");
                    }}
                  >
                    <Pencil className="size-3.5" aria-hidden />
                    Edit
                  </Button>
                  {m.source === "ai_photo" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-foreground relative gap-1.5 after:absolute after:-inset-1.5"
                      onClick={() => {
                        setEditingId(m.id);
                        setViewMode("rescan");
                      }}
                    >
                      <Camera className="size-3.5" aria-hidden />
                      Re-scan
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:bg-status-error-soft hover:text-status-error-fg relative gap-1.5 after:absolute after:-inset-1.5"
                    onClick={() => handleDelete(m.id)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Delete
                  </Button>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
