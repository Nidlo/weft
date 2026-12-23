"use client";

import type { ReactNode } from "react";
import { useFeature, type FeatureKey } from "@/lib/features";

/** Renders its children only while the feature is switched on for the user. */
export function Feature({
  name,
  children,
}: {
  name: FeatureKey;
  children: ReactNode;
}) {
  return useFeature(name) ? <>{children}</> : null;
}
