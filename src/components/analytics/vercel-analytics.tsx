"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { useConsent } from "@/lib/consent/use-consent";

/**
 * Vercel Analytics (page views) + Speed Insights (Core Web Vitals),
 * gated behind the user's analytics consent. Both beacons are
 * cookieless, but the app presents an explicit analytics-consent
 * choice and the /cookies policy documents a single "analytics"
 * category - firing telemetry after a decline would contradict that,
 * so we render nothing until consent is granted.
 *
 * `useConsent` is a useSyncExternalStore, so accepting in the banner
 * flips this on without a reload.
 */
export function VercelAnalytics() {
  const { analytics } = useConsent();

  if (!analytics) return null;

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
