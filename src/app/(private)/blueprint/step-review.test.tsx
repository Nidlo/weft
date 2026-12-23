import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { StepReview } from "./step-review";

const inThreeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);

vi.mock("@/lib/stores/blueprint", () => ({
  useBlueprintStore: () => ({
    garmentType: "kaba",
    garmentTypeOther: "",
    occasion: "wedding",
    designDetails: {},
    additionalDetails: [],
    freeText: "",
    referenceImages: [],
    fabricType: "kente",
    fabricTypeOther: "",
    fabricColour: "",
    fabricColourHex: "",
    clientProvidingFabric: true,
    fabricNotes: "",
    measurementId: null,
    budgetMin: "500",
    budgetMax: "900",
    deadline: inThreeDays,
    notes: "",
  }),
}));

vi.mock("@/lib/hooks/use-blueprint-options", () => ({
  useBlueprintOptions: () => ({ options: null }),
}));

vi.mock("@/lib/hooks/use-measurements", () => ({
  useMeasurements: () => ({ measurements: [] }),
}));

describe("StepReview", () => {
  it("names each edit button after its section and jumps to that step", () => {
    const onEditStep = vi.fn();
    render(<StepReview onEditStep={onEditStep} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Fabric" }));

    expect(onEditStep).toHaveBeenCalledWith(3);
  });

  it("shows the busy state while the draft is saving", () => {
    render(
      <StepReview onEditStep={vi.fn()} onSaveAsDraft={vi.fn()} savingDraft />
    );

    const button = screen.getByRole("button", { name: /saving/i });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
  });

  it("tags a deadline under a week away as a rush and marks client fabric", () => {
    render(<StepReview onEditStep={vi.fn()} />);

    expect(
      screen.getByText("Rush").closest("[data-slot=badge]")
    ).toHaveAttribute("data-variant", "warning");
    expect(
      screen.getByText("Client providing fabric").closest("[data-slot=badge]")
    ).toHaveAttribute("data-variant", "info");
  });
});
