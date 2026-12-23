import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const store = vi.fn();
const setField = vi.fn();

vi.mock("@/lib/stores/blueprint", () => ({
  useBlueprintStore: () => store(),
}));

vi.mock("@/lib/hooks/use-blueprint-options", () => ({
  useBlueprintOptions: () => ({
    loading: false,
    options: {
      garmentFields: { kaba: ["neckline", "additional_detail"] },
      designFields: {
        neckline: [{ value: "v", label: "V-neck" }],
        additional_detail: [
          { value: "beads", label: "Beadwork" },
          { value: "lace", label: "Lace trim" },
        ],
      },
    },
  }),
}));

import { StepDesign } from "./step-design";

beforeEach(() => {
  setField.mockReset();
  store.mockReturnValue({
    garmentType: "kaba",
    designDetails: {},
    additionalDetails: ["beads"],
    freeText: "Gold thread",
    setField,
  });
});

describe("StepDesign", () => {
  it("shows chosen additional details as pressed tags and toggles them", () => {
    render(<StepDesign />);
    expect(
      screen.getByRole("group", { name: "Additional details" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Beadwork" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByRole("button", { name: "Lace trim" }));
    expect(setField).toHaveBeenCalledWith("additionalDetails", [
      "beads",
      "lace",
    ]);
  });

  it("picks a design option inside its named group", () => {
    render(<StepDesign />);
    expect(screen.getByRole("group", { name: "Neckline" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "V-neck" }));
    expect(setField).toHaveBeenCalledWith("designDetails", { neckline: "v" });
  });

  it("labels the notes field and counts its characters", () => {
    render(<StepDesign />);
    const notes = screen.getByRole("textbox", { name: "Additional notes" });
    expect(notes).toHaveAccessibleDescription("11/500 characters");
  });
});
