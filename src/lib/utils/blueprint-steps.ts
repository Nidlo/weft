import type { BlueprintFields } from "@/lib/stores/blueprint";

/** Position of the wizard's last step, "Review", which needs no input. */
const REVIEW_STEP = 6;

/** Whether a step of the blueprint wizard has everything it needs. */
export function isStepComplete(step: number, fields: BlueprintFields): boolean {
  switch (step) {
    case 0: // Garment & Occasion
      return (
        fields.garmentType !== "" &&
        (fields.garmentType !== "other" ||
          fields.garmentTypeOther.trim().length > 0) &&
        fields.occasion !== ""
      );
    case 1: // Design Details
      return (
        Object.keys(fields.designDetails).length > 0 ||
        fields.additionalDetails.length > 0 ||
        fields.freeText.trim().length > 0
      );
    case 2: // Reference Images (optional)
      return true;
    case 3: // Fabric
      return (
        fields.fabricType !== "" &&
        (fields.fabricType !== "other" ||
          fields.fabricTypeOther.trim().length > 0)
      );
    case 4: // Measurements
      return fields.measurementId !== "";
    case 5: // Budget & Timeline
      return (
        Number(fields.budgetMin) > 0 &&
        Number(fields.budgetMax) >= Number(fields.budgetMin) &&
        fields.deadline !== ""
      );
    default:
      return true;
  }
}

/** The first step still missing something, or the review when none is. */
export function firstIncompleteStep(fields: BlueprintFields): number {
  let step = 0;
  while (step < REVIEW_STEP && isStepComplete(step, fields)) step++;
  return step;
}
