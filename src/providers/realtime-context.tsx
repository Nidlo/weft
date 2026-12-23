"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type Echo from "laravel-echo";

interface RealtimeContextValue {
  echo: Echo<"reverb"> | null;
  setEcho: (echo: Echo<"reverb"> | null) => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  echo: null,
  setEcho: () => undefined,
});

/**
 * Holds the live Echo connection for pages that subscribe to channels.
 * It renders its children on the server like any other wrapper; the
 * connection itself is opened by RealtimeConnector, loaded only in the
 * browser, so page bodies stay in the server-rendered HTML.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [echo, setEcho] = useState<Echo<"reverb"> | null>(null);

  return (
    <RealtimeContext.Provider value={{ echo, setEcho }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime(): { echo: Echo<"reverb"> | null } {
  return { echo: useContext(RealtimeContext).echo };
}

export function useSetRealtimeEcho(): (echo: Echo<"reverb"> | null) => void {
  return useContext(RealtimeContext).setEcho;
}
