import type { BlueprintFields } from "@/lib/stores/blueprint";
import type { BlueprintData, GqlBlueprintDraft } from "@/types/graphql";

/**
 * Orders a designer entered for a walk-in client name two fields
 * differently from the wizard's own blueprint.
 */
type StoredBlueprint = Partial<BlueprintData> & {
  description?: string;
  fabric_types?: string[];
};

/**
 * Blueprint JSON back onto the wizard's fields. Inverse of buildBlueprint()
 * in blueprint/page.tsx. Reference images keep their URL only: without the
 * file id, cancelling an order made from a copy can't delete the original's
 * pictures.
 */
export function blueprintToStoreFields(
  blueprint: StoredBlueprint | null | undefined
): Partial<BlueprintFields> {
  const bp = blueprint ?? {};

  return {
    garmentType: bp.garment_type ?? "",
    garmentTypeOther: bp.garment_type_other ?? "",
    occasion: bp.occasion ?? "",
    designDetails: bp.design_details ?? {},
    additionalDetails: bp.additional_details ?? [],
    freeText: bp.free_text ?? bp.description ?? "",
    referenceImages: (bp.reference_images ?? []).map((url) => ({
      url,
      publicId: "",
      name: "",
    })),
    fabricType: bp.fabric_type ?? bp.fabric_types?.[0] ?? "",
    fabricTypeOther: bp.fabric_type_other ?? "",
    fabricColour: bp.fabric_colour ?? "",
    fabricColourHex: bp.fabric_colour_hex ?? "",
    clientProvidingFabric: bp.client_providing_fabric ?? false,
    fabricNotes: bp.fabric_notes ?? "",
  };
}

/**
 * Hydrate the blueprint wizard's Zustand fields from an existing draft so
 * "Revise" reopens the wizard pre-filled instead of starting blank.
 *
 * Budgets are stored in pesewas on the draft but the wizard edits whole-GHS
 * strings, so divide by 100.
 */
export function draftToStoreFields(
  draft: GqlBlueprintDraft
): Partial<BlueprintFields> {
  const fields: Partial<BlueprintFields> = {
    ...blueprintToStoreFields(draft.blueprint),
    notes: draft.revisions?.at(-1)?.message ?? "",
  };

  if (draft.budgetMin != null) {
    fields.budgetMin = String(draft.budgetMin / 100);
  }
  if (draft.budgetMax != null) {
    fields.budgetMax = String(draft.budgetMax / 100);
  }
  if (draft.proposedDeadline) {
    fields.deadline = draft.proposedDeadline;
  }

  return fields;
}
