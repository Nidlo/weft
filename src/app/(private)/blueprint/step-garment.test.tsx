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
      garmentTypes: [
        { value: "kaba", label: "Kaba & Slit" },
        { value: "agbada", label: "Agbada" },
      ],
      occasions: [{ value: "wedding", label: "Wedding" }],
    },
  }),
}));

import { StepGarment } from "./step-garment";

beforeEach(() => {
  setField.mockReset();
  store.mockReturnValue({
    garmentType: "kaba",
    garmentTypeOther: "",
    occasion: "",
    setField,
  });
});

describe("StepGarment", () => {
  it("marks the chosen garment card as pressed inside a named group", () => {
    render(<StepGarment />);
    const group = screen.getByRole("group", { name: "What type of garment?" });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kaba & Slit" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Agbada" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("selects a garment and an occasion on click", () => {
    render(<StepGarment />);
    fireEvent.click(screen.getByRole("button", { name: "Agbada" }));
    expect(setField).toHaveBeenCalledWith("garmentType", "agbada");
    fireEvent.click(screen.getByRole("button", { name: "Wedding" }));
    expect(setField).toHaveBeenCalledWith("occasion", "wedding");
  });

  it("labels the free-text field when Other is chosen", () => {
    store.mockReturnValue({
      garmentType: "other",
      garmentTypeOther: "",
      occasion: "",
      setField,
    });
    render(<StepGarment />);
    expect(
      screen.getByRole("textbox", { name: "Garment type" })
    ).toBeRequired();
  });
});
