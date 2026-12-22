import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { BudgetInput } from "./budget-input";

function renderBudget(props: Partial<Parameters<typeof BudgetInput>[0]> = {}) {
  return render(
    <BudgetInput
      minGhs=""
      maxGhs=""
      onMinChange={vi.fn()}
      onMaxChange={vi.fn()}
      {...props}
    />
  );
}

describe("BudgetInput", () => {
  it("labels both boxes and shows GHS inside them", () => {
    renderBudget();
    expect(screen.getByLabelText("Minimum")).toBeInTheDocument();
    expect(screen.getByLabelText("Maximum")).toBeInTheDocument();
    expect(screen.getAllByText("GHS")).toHaveLength(2);
  });

  it("shows the error passed in for an empty minimum", () => {
    renderBudget({ minError: "Enter a minimum budget." });
    const min = screen.getByLabelText("Minimum");
    expect(min).toHaveAttribute("aria-invalid", "true");
    expect(min).toHaveAccessibleDescription("Enter a minimum budget.");
  });

  it("flags a minimum above the maximum on the Maximum box", () => {
    renderBudget({ minGhs: "500", maxGhs: "200" });
    expect(screen.getByLabelText("Maximum")).toHaveAccessibleDescription(
      "Minimum cannot exceed maximum"
    );
  });
});
