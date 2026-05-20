import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MeasurementUnit } from "@/lib/utils/measurement";

/**
 * Image-quality picker exposed in /settings. Drives the multiplier
 * inside `useImageThumbnail` so saver pulls roughly a quarter of the
 * bytes a standard render does, while high bumps to 1.5x for retina
 * and zoom users on fast connections.
 */
export type ImageQuality = "saver" | "standard" | "high";

interface PreferencesState {
  measurementUnit: MeasurementUnit;
  imageQuality: ImageQuality;
  _hasHydrated: boolean;
  setMeasurementUnit: (unit: MeasurementUnit) => void;
  toggleMeasurementUnit: () => void;
  setImageQuality: (quality: ImageQuality) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      measurementUnit: "inches",
      imageQuality: "standard",
      _hasHydrated: false,
      setMeasurementUnit: (unit) => set({ measurementUnit: unit }),
      toggleMeasurementUnit: () =>
        set({
          measurementUnit: get().measurementUnit === "inches" ? "cm" : "inches",
        }),
      setImageQuality: (quality) => set({ imageQuality: quality }),
    }),
    {
      name: "nidlo-preferences",
      partialize: (state) => ({
        measurementUnit: state.measurementUnit,
        imageQuality: state.imageQuality,
      }),
      // Zustand v5 + persist: setState inside onRehydrateStorage is overwritten
      // by the merge step. Use skipHydration + onFinishHydration so the
      // _hasHydrated flag survives. (W-NEXT-12)
      skipHydration: true,
    }
  )
);

if (typeof window !== "undefined") {
  usePreferencesStore.persist.onFinishHydration(() => {
    usePreferencesStore.setState({ _hasHydrated: true });
  });
  void usePreferencesStore.persist.rehydrate();
}
