import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const store = vi.fn();
const setField = vi.fn();
const measurements = vi.fn();

vi.mock("@/lib/stores/blueprint", () => ({
  useBlueprintStore: () => store(),
}));

vi.mock("@/lib/hooks/use-measurements", () => ({
  useMeasurements: () => ({
    measurements: measurements(),
    loading: false,
    refetch: vi.fn(),
  }),
  useCreateMeasurement: () => ({ createMeasurement: vi.fn(), loading: false }),
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useClientMeasurements: () => ({
    measurements: [],
    loading: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/app/(private)/measurements/manual-form", () => ({
  ManualForm: () => null,
}));
vi.mock("@/app/(private)/measurements/ai-flow", () => ({
  AiFlow: () => null,
}));

import { StepMeasurements } from "./step-measurements";

const PROFILES = [
  {
    id: "m-1",
    label: "Everyday",
    isDefault: true,
    source: "manual",
    dataMm: { upper_body: { bust: 940 } },
    manualOverridesMm: null,
    aiBaselineMm: null,
  },
  {
    id: "m-2",
    label: "Wedding fit",
    isDefault: false,
    source: "ai_photo",
    dataMm: { upper_body: { bust: 950 } },
    manualOverridesMm: null,
    aiBaselineMm: null,
  },
];

beforeEach(() => {
  setField.mockReset();
  measurements.mockReturnValue(PROFILES);
  store.mockReturnValue({
    measurementSource: "saved_profile",
    measurementId: "m-1",
    setField,
  });
});

describe("StepMeasurements", () => {
  it("marks the chosen source inside a named group", () => {
    render(<StepMeasurements />);
    const group = screen.getByRole("group", {
      name: /How would you like to provide measurements/,
    });
    expect(group).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Saved profile/ })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("marks the picked profile and picks another on click", () => {
    render(<StepMeasurements />);
    expect(screen.getByRole("button", { name: /Everyday/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(screen.getByRole("button", { name: /Wedding fit/ }));
    expect(setField).toHaveBeenCalledWith("measurementId", "m-2");
  });

  it("disables the saved profile source when there are no profiles", () => {
    measurements.mockReturnValue([]);
    store.mockReturnValue({
      measurementSource: "",
      measurementId: "",
      setField,
    });
    render(<StepMeasurements />);
    expect(
      screen.getByRole("button", { name: /Saved profile/ })
    ).toBeDisabled();
  });
});
