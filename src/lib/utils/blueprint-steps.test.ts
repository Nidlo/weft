import { describe, it, expect } from "vitest";

import {
  useBlueprintStore,
  type BlueprintFields,
} from "@/lib/stores/blueprint";
import { firstIncompleteStep, isStepComplete } from "./blueprint-steps";

const EMPTY: BlueprintFields = useBlueprintStore.getInitialState();
const FULL: BlueprintFields = {
  ...EMPTY,
  garmentType: "kaba",
  occasion: "wedding",
  freeText: "Fitted",
  fabricType: "lace",
  measurementId: "m1",
  budgetMin: "200",
  budgetMax: "500",
  deadline: "2027-02-01",
};

describe("isStepComplete", () => {
  it.each([
    ["garment", 0, { garmentType: "" }],
    ["a named custom garment", 0, { garmentType: "other" }],
    ["occasion", 0, { occasion: "" }],
    ["design", 1, { freeText: "  " }],
    ["fabric", 3, { fabricType: "" }],
    ["a named custom fabric", 3, { fabricType: "other" }],
    ["measurements", 4, { measurementId: "" }],
    ["budget", 5, { budgetMin: "" }],
    ["a maximum above the minimum", 5, { budgetMax: "100" }],
    ["deadline", 5, { deadline: "" }],
  ])("needs %s", (_, step, missing) => {
    expect(isStepComplete(step, FULL)).toBe(true);
    expect(isStepComplete(step, { ...FULL, ...missing })).toBe(false);
  });

  it("never blocks on reference images or the review", () => {
    expect(isStepComplete(2, EMPTY)).toBe(true);
    expect(isStepComplete(6, EMPTY)).toBe(true);
  });
});

describe("firstIncompleteStep", () => {
  it("finds the first gap, skipping optional steps", () => {
    expect(firstIncompleteStep(EMPTY)).toBe(0);
    expect(firstIncompleteStep({ ...FULL, fabricType: "" })).toBe(3);
    expect(firstIncompleteStep({ ...FULL, deadline: "" })).toBe(5);
  });

  it("lands on the review when nothing is missing", () => {
    expect(firstIncompleteStep(FULL)).toBe(6);
  });
});
