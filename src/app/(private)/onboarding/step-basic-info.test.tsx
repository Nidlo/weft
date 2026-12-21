import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("@/components/shared/location-picker", () => ({
  LocationPicker: () => null,
}));

import { useOnboardingStore } from "@/lib/stores/onboarding";
import { StepBasicInfo } from "./step-basic-info";

beforeEach(() => {
  useOnboardingStore.getState().reset();
});

describe("<StepBasicInfo />", () => {
  it("shows an error when a required name is left too short, and clears it once valid", () => {
    render(<StepBasicInfo />);
    const firstName = screen.getByLabelText(/first name/i);

    expect(firstName).not.toHaveAttribute("aria-invalid");
    fireEvent.blur(firstName);

    expect(screen.getByText("Enter at least 2 letters")).toBeInTheDocument();
    expect(firstName).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(firstName, { target: { value: "Ko" } });

    expect(
      screen.queryByText("Enter at least 2 letters")
    ).not.toBeInTheDocument();
    expect(firstName).not.toHaveAttribute("aria-invalid");
  });

  it("marks the names mandatory and the other fields optional", () => {
    render(<StepBasicInfo />);

    expect(screen.getAllByText("Mandatory")).toHaveLength(2);
    expect(screen.getAllByText("Optional").length).toBeGreaterThanOrEqual(3);
  });
});
