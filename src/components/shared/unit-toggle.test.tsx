import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { UnitSegmentedControl, UnitToggle } from "./unit-toggle";
import { usePreferencesStore } from "@/lib/stores/preferences";

beforeEach(() => {
  usePreferencesStore.setState({
    measurementUnit: "inches",
    _hasHydrated: true,
  });
});

describe("UnitToggle", () => {
  it("renders a measurement-unit radiogroup with the saved unit checked", () => {
    render(<UnitToggle />);
    expect(
      screen.getByRole("radiogroup", { name: /measurement unit/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /inches/i })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByRole("radio", { name: /centimeters/i })).toHaveAttribute(
      "aria-checked",
      "false"
    );
  });

  it("saves the picked unit to the persisted store", () => {
    render(<UnitToggle />);
    fireEvent.click(screen.getByRole("radio", { name: /centimeters/i }));
    expect(usePreferencesStore.getState().measurementUnit).toBe("cm");
    fireEvent.click(screen.getByRole("radio", { name: /inches/i }));
    expect(usePreferencesStore.getState().measurementUnit).toBe("inches");
  });
});

describe("UnitSegmentedControl", () => {
  it("moves the choice with the arrow keys and keeps only the checked segment tabbable", () => {
    const onChange = vi.fn();
    render(<UnitSegmentedControl value="cm" onChange={onChange} />);
    const cm = screen.getByRole("radio", { name: /centimeters/i });
    expect(cm).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: /inches/i })).toHaveAttribute(
      "tabindex",
      "-1"
    );
    fireEvent.keyDown(cm, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("inches");
    fireEvent.keyDown(cm, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith("inches");
    fireEvent.keyDown(cm, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("inches");
  });
});
