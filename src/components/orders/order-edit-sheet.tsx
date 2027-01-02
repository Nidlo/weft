"use client";

import { useState } from "react";
import { useBlueprintOptions } from "@/lib/hooks/use-blueprint-options";
import { useUpdateOrder } from "@/lib/hooks/use-orders";
import { pesewasToGhs } from "@/lib/utils/order";
import type { GqlOrderDetail } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Pencil } from "lucide-react";
import { toast } from "sonner";

import { GarmentTypeCombobox } from "./garment-type-combobox";
import { FabricTypeCombobox } from "./fabric-type-combobox";
import { AdditionalDetailsCombobox } from "./additional-details-combobox";
import { ReferenceImageUpload } from "./reference-image-upload";
import { MeasurementSelector } from "./measurement-selector";
import { BudgetInput } from "./budget-input";
import { VoiceInput } from "./voice-input";

interface OrderEditSheetProps {
  order: GqlOrderDetail;
  isDesigner: boolean;
  onSuccess: () => void;
}

export function OrderEditSheet({
  order,
  isDesigner,
  onSuccess,
}: OrderEditSheetProps) {
  const [open, setOpen] = useState(false);
  const { options } = useBlueprintOptions();
  const { updateOrder, loading: saving } = useUpdateOrder();

  // Editable state - initialized from order
  const [garmentType, setGarmentType] = useState("");
  const [fabricTypes, setFabricTypes] = useState<string[]>([]);
  const [additionalDetails, setAdditionalDetails] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [referenceImagePublicIds, setReferenceImagePublicIds] = useState<
    string[]
  >([]);
  const [budgetMinGhs, setBudgetMinGhs] = useState("");
  const [budgetMaxGhs, setBudgetMaxGhs] = useState("");
  const [confirmedPriceGhs, setConfirmedPriceGhs] = useState("");
  const [notes, setNotes] = useState("");
  const [measurementId, setMeasurementId] = useState<string | undefined>(
    undefined
  );
  // Track which (orderId, openCount) snapshot we've seeded the form from.
  // Setting state during render guarded by a transition flag is the React 19
  // way to reset form state when a prop changes - no effect required.
  const [seededFor, setSeededFor] = useState<string | null>(null);
  const seedKey = open ? `${order.id}` : null;

  if (open && seedKey !== seededFor) {
    setSeededFor(seedKey);
    const bp = order.blueprint as unknown as Record<string, unknown> | null;
    setGarmentType(order.blueprint?.garment_type ?? "");
    setFabricTypes((bp?.fabric_types as string[] | undefined) ?? []);
    setAdditionalDetails(
      (bp?.additional_details as string[] | undefined) ?? []
    );
    setDescription((bp?.description as string | undefined) ?? "");
    setReferenceImages((bp?.reference_images as string[] | undefined) ?? []);
    setReferenceImagePublicIds(
      (bp?.reference_image_public_ids as string[] | undefined) ?? []
    );
    setBudgetMinGhs(pesewasToGhs(order.budgetMin ?? 0));
    setBudgetMaxGhs(pesewasToGhs(order.budgetMax ?? 0));
    setConfirmedPriceGhs(
      order.confirmedPrice !== null ? pesewasToGhs(order.confirmedPrice) : ""
    );
    setNotes(order.notes ?? "");
    setMeasurementId(order.measurementId ?? undefined);
  } else if (!open && seededFor !== null) {
    setSeededFor(null);
  }

  const handleSave = async () => {
    let budgetMin: number | undefined;
    let budgetMax: number | undefined;
    let confirmedPriceInput: number | null | undefined;

    if (isDesigner) {
      budgetMin = Math.round(parseFloat(budgetMinGhs) * 100);
      budgetMax = Math.round(parseFloat(budgetMaxGhs) * 100);

      if (isNaN(budgetMin) || isNaN(budgetMax) || budgetMin > budgetMax) {
        toast.error("Invalid budget range.");
        return;
      }

      const trimmedPrice = confirmedPriceGhs.trim();
      if (trimmedPrice === "") {
        confirmedPriceInput = undefined;
      } else {
        const pesewas = Math.round(parseFloat(trimmedPrice) * 100);
        if (isNaN(pesewas) || pesewas <= 0) {
          toast.error("Agreed price must be greater than zero.");
          return;
        }
        confirmedPriceInput = pesewas;
      }
    }

    const result = await updateOrder({
      orderId: order.id,
      ...(isDesigner && {
        garmentType: garmentType || undefined,
        budgetMin,
        budgetMax,
        ...(confirmedPriceInput !== undefined && {
          confirmedPrice: confirmedPriceInput,
        }),
        description: description.trim() || undefined,
        referenceImages:
          referenceImages.length > 0 ? referenceImages : undefined,
        // Sent only when we actually have publicIds - sending undefined
        // skips the diff/delete logic on the server, preserving legacy
        // rows (those have no publicIds and don't need cleanup).
        referenceImagePublicIds:
          referenceImagePublicIds.length > 0
            ? referenceImagePublicIds
            : undefined,
        fabricTypes: fabricTypes.length > 0 ? fabricTypes : undefined,
        additionalDetails:
          additionalDetails.length > 0 ? additionalDetails : undefined,
        measurementId: measurementId ?? undefined,
      }),
      notes: notes.trim() || undefined,
    });

    if (result) {
      toast.success("Order updated");
      setOpen(false);
      onSuccess();
    } else {
      toast.error("Failed to update order.");
    }
  };

  const handleVoiceTranscript = (text: string) => {
    setDescription((prev) => (prev ? prev + " " + text : text));
  };

  const isTerminal = ["delivered", "cancelled", "declined"].includes(
    order.status
  );
  if (isTerminal) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {/* Size matches the "Advance to <next stage>" Primary button it sits
            next to on the order detail page - used to be `size="sm"` which
            looked like a secondary chip. */}
        <Button variant="outline" size="lg" className="gap-1.5">
          <Pencil className="size-4" aria-hidden />
          Edit Order
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[90vh] w-full overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle>Edit Order</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6 px-4 pb-6 sm:px-6">
          {/* Designer-only fields */}
          {isDesigner && (
            <>
              {/* Garment Type */}
              <Field htmlFor="edit-garment-type" label="Garment Type" required>
                <GarmentTypeCombobox
                  options={options?.garmentTypes ?? []}
                  value={garmentType}
                  onChange={setGarmentType}
                />
              </Field>

              {/* Fabric Types */}
              <Field htmlFor="edit-fabric-types" label="Fabric Types">
                <FabricTypeCombobox
                  options={options?.fabricTypes ?? []}
                  selected={fabricTypes}
                  onChange={setFabricTypes}
                />
              </Field>

              {/* Additional details (ruffles, pleats, embroidery...) */}
              <Field
                htmlFor="edit-additional-details"
                label="Additional details"
              >
                <AdditionalDetailsCombobox
                  options={options?.designFields?.additional_detail ?? []}
                  selected={additionalDetails}
                  onChange={setAdditionalDetails}
                />
              </Field>

              {/* Description + voice */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-description">Description</Label>
                  <VoiceInput onTranscript={handleVoiceTranscript} />
                </div>
                <Textarea
                  id="edit-description"
                  placeholder="Describe the garment..."
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Reference Images */}
              <div className="space-y-2">
                <p className="text-p1 font-medium">Reference Images</p>
                <ReferenceImageUpload
                  images={referenceImages}
                  onChange={setReferenceImages}
                  publicIds={referenceImagePublicIds}
                  onPublicIdsChange={setReferenceImagePublicIds}
                />
              </div>

              <BudgetInput
                minGhs={budgetMinGhs}
                maxGhs={budgetMaxGhs}
                onMinChange={setBudgetMinGhs}
                onMaxChange={setBudgetMaxGhs}
              />

              <Field
                htmlFor="confirmed-price"
                label="Agreed price (GHS)"
                hint="Saved as the new agreed total. The client gets a notification; they can pay or propose a counter, but the amount you set is what the schedule and offline-payment totals reconcile against."
                className="space-y-2"
              >
                <Input
                  data-testid="confirmed-price-field"
                  className="h-11"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={
                    order.confirmedPrice !== null
                      ? "e.g. 250.00"
                      : "Leave blank to keep the budget range"
                  }
                  value={confirmedPriceGhs}
                  onChange={(e) => setConfirmedPriceGhs(e.target.value)}
                />
              </Field>

              {/* Measurement - picks from the linked client's vault when
                  client_id is set, the walk-in's pending rows when only
                  client_phone is set, or the designer's own body vault
                  when neither (e.g. a prototype). Backend's
                  MeasurementAccessGuard validates the chosen id against
                  the post-update order state. */}
              <MeasurementSelector
                clientId={order.clientId}
                pendingClientPhone={order.clientId ? null : order.clientPhone}
                value={measurementId}
                onChange={setMeasurementId}
              />
            </>
          )}

          {/* Notes (both designer and client) */}
          <Field htmlFor="edit-notes" label="Notes">
            <Textarea
              placeholder="Order instructions, special requirements..."
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>

          {/* Save */}
          <Button
            onClick={handleSave}
            loading={saving}
            loadingLabel="Saving..."
            size="lg"
            className="w-full"
          >
            Save Changes
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
