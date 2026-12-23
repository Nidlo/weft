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
      fabricTypes: [
        { value: "kente", label: "Kente" },
        { value: "lace", label: "Lace" },
      ],
    },
  }),
}));

import { StepFabric } from "./step-fabric";

function state(overrides: Record<string, unknown> = {}) {
  return {
    fabricType: "kente",
    fabricTypeOther: "",
    fabricColour: "",
    fabricColourHex: "",
    clientProvidingFabric: false,
    fabricNotes: "",
    setField,
    ...overrides,
  };
}

beforeEach(() => {
  setField.mockReset();
  store.mockReturnValue(state());
});

describe("StepFabric", () => {
  it("shows the chosen fabric in a labelled mandatory dropdown", () => {
    render(<StepFabric />);
    const trigger = screen.getByRole("combobox", { name: "Fabric type" });
    expect(trigger).toHaveTextContent("Kente");
    expect(trigger).toHaveAttribute("aria-required", "true");
  });

  it("asks for a description when the fabric is Other", () => {
    store.mockReturnValue(state({ fabricType: "other" }));
    render(<StepFabric />);
    expect(
      screen.getByRole("textbox", { name: "Describe the fabric" })
    ).toHaveAttribute("aria-required", "true");
  });

  it("toggles who provides the fabric", () => {
    render(<StepFabric />);
    fireEvent.click(
      screen.getByRole("switch", { name: "I will provide the fabric" })
    );
    expect(setField).toHaveBeenCalledWith("clientProvidingFabric", true);
  });
});
