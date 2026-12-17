"use client";

import { useEffect, useState } from "react";

interface MaintenanceStatus {
  active: boolean;
  message: string | null;
  since: string | null;
}

const POLL_INTERVAL_MS = 30_000;
const OFF_STATE: MaintenanceStatus = {
  active: false,
  message: null,
  since: null,
};

/**
 * QA-AD-OPS-011 (frontend half) - Sticky red banner shown across all
 * PWA tabs when the backend's maintenance flag is on. Polls
 * `/api/system/maintenance` every 30s so an operator who flips the
 * toggle in the admin panel sees the banner appear without a manual
 * page refresh on user devices. Renders nothing when the flag is off
 * (the common case), so cost on the happy path is one fetch every
 * 30s + a cheap render-bail.
 *
 * Uses a bare interval+fetch instead of TanStack Query because this is
 * the only consumer of TanStack in the app - pulling in a query client
 * for one polling endpoint loaded the whole library on every page.
 */
export function MaintenanceBanner() {
  const [data, setData] = useState<MaintenanceStatus>(OFF_STATE);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
    const statusUrl =
      apiUrl.replace(/\/graphql$/, "") + "/api/system/maintenance";

    let cancelled = false;

    const fetchStatus = async () => {
      try {
        const response = await fetch(statusUrl, {
          credentials: "include",
          headers: { Accept: "application/json" },
        });
        if (!response.ok || cancelled) {
          // A failed poll shouldn't shout "maintenance!" - keep the
          // off-state so a single network hiccup doesn't strand users
          // on a banner with no escape.
          if (!cancelled) setData(OFF_STATE);
          return;
        }
        const payload = (await response.json()) as MaintenanceStatus;
        if (!cancelled) setData(payload);
      } catch {
        if (!cancelled) setData(OFF_STATE);
      }
    };

    fetchStatus();
    const id = setInterval(fetchStatus, POLL_INTERVAL_MS);
    const onFocus = () => fetchStatus();
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (!data.active) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="maintenance-banner"
      className="border-status-warning/40 bg-status-warning-soft text-foreground sticky top-0 z-50 w-full border-b"
    >
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-3 px-4 py-2 text-sm">
        <span className="text-status-warning-fg font-semibold">
          Maintenance:
        </span>
        <span>{data.message ?? "Nidlo is briefly offline."}</span>
        {data.since && (
          <span className="ml-auto font-mono text-xs opacity-75">
            since {formatSince(data.since)}
          </span>
        )}
      </div>
    </div>
  );
}

function formatSince(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  // Local time, no seconds - operators care about "started 3 min ago",
  // not exact ISO precision. The full ISO is in the audit log.
  return parsed.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}
