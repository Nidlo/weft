import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const store = vi.fn();
const setField = vi.fn();

vi.mock("@/lib/stores/blueprint", () => ({
  useBlueprintStore: () => store(),
}));

import { StepBudget } from "./step-budget";

function state(overrides: Record<string, unknown> = {}) {
  return {
    budgetMin: "",
    budgetMax: "",
    deadline: "",
    notes: "",
    setField,
    ...overrides,
  };
}

beforeEach(() => {
  setField.mockReset();
  store.mockReturnValue(state());
});

describe("StepBudget", () => {
  it("shows an error after leaving the minimum empty", () => {
    render(<StepBudget />);
    const min = screen.getByRole("spinbutton", { name: "Minimum" });
    expect(min).not.toHaveAttribute("aria-invalid");
    fireEvent.blur(min);
    expect(min).toHaveAttribute("aria-invalid", "true");
    expect(min).toHaveAccessibleDescription("Enter a minimum budget.");
  });

  it("flags a maximum below the minimum", () => {
    store.mockReturnValue(state({ budgetMin: "500", budgetMax: "200" }));
    render(<StepBudget />);
    expect(
      screen.getByRole("spinbutton", { name: "Maximum" })
    ).toHaveAccessibleDescription("Maximum must be at least the minimum.");
  });

  it("shows the currency inside both amount boxes", () => {
    render(<StepBudget />);
    expect(screen.getAllByText("GHS")).toHaveLength(2);
    expect(
      screen.getByRole("group", { name: "Budget range" })
    ).toBeInTheDocument();
  });
});
