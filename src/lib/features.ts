import { useAuthStore } from "@/lib/stores/auth";

export type FeatureKey =
  | "ateliers"
  | "account_switcher"
  | "atelier_roles"
  | "team_production"
  | "team_thread"
  | "atelier_insights"
  | "atelier_finance"
  | "data_export"
  | "vacation_mode";

/**
 * Whether a feature is switched on for the signed-in user. Reads the
 * keys the Me query loaded into the auth store, so a check never sends
 * a request of its own.
 */
export function useFeature(key: FeatureKey): boolean {
  return useAuthStore((state) => state.user?.features?.includes(key) ?? false);
}
