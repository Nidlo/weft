import { describe, it, expect, beforeEach } from "vitest";
import { usePreferencesStore } from "./preferences";

describe("usePreferencesStore", () => {
  beforeEach(() => {
    usePreferencesStore.setState({
      measurementUnit: "inches",
      imageQuality: "standard",
      _hasHydrated: false,
    });
  });

  it("defaults to inches", () => {
    expect(usePreferencesStore.getState().measurementUnit).toBe("inches");
  });

  it("sets the measurement unit", () => {
    usePreferencesStore.getState().setMeasurementUnit("cm");
    expect(usePreferencesStore.getState().measurementUnit).toBe("cm");
  });

  it("toggles between inches and cm", () => {
    expect(usePreferencesStore.getState().measurementUnit).toBe("inches");
    usePreferencesStore.getState().toggleMeasurementUnit();
    expect(usePreferencesStore.getState().measurementUnit).toBe("cm");
    usePreferencesStore.getState().toggleMeasurementUnit();
    expect(usePreferencesStore.getState().measurementUnit).toBe("inches");
  });

  it("defaults imageQuality to standard", () => {
    expect(usePreferencesStore.getState().imageQuality).toBe("standard");
  });

  it("sets the image quality preference", () => {
    usePreferencesStore.getState().setImageQuality("saver");
    expect(usePreferencesStore.getState().imageQuality).toBe("saver");
    usePreferencesStore.getState().setImageQuality("high");
    expect(usePreferencesStore.getState().imageQuality).toBe("high");
  });
});
