"use client";

import { useAuthStore } from "@/lib/stores/auth";

/**
 * QA-AD-USER-012 - Sticky top banner that surfaces an active admin
 * impersonation session. Reads `isImpersonated` + `impersonatorEmail` off
 * the auth store (sourced from the GraphQL `me` query) and links to the
 * backend's stop endpoint, which clears the impersonation session and
 * returns the operator to /admin.
 *
 * Renders nothing for normal sessions (the most common case), so cost on
 * the happy path is one cheap selector read.
 */
export function ImpersonationBanner() {
  const isImpersonated = useAuthStore(
    (state) => state.user?.isImpersonated ?? false
  );
  const impersonatorEmail = useAuthStore(
    (state) => state.user?.impersonatorEmail ?? null
  );
  const target = useAuthStore((state) => state.user);

  if (!isImpersonated) {
    return null;
  }

  // Stop ends this app session only (the admin's own session is separate).
  // The route accepts GET so the banner can be a plain link.
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
  const stopUrl = apiUrl.replace(/\/graphql$/, "") + "/impersonation/stop";

  const targetLabel =
    target?.fullName ?? target?.email ?? target?.phone ?? "this user";

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="impersonation-banner"
      className="border-status-info/40 bg-status-info-soft text-foreground sticky top-0 z-50 w-full border-b"
    >
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 text-sm">
        <div>
          <span className="font-semibold">Acting as {targetLabel}.</span>{" "}
          {impersonatorEmail ? (
            <span>Return to your admin session ({impersonatorEmail}).</span>
          ) : (
            <span>Return to your admin session.</span>
          )}
        </div>
        <a
          href={stopUrl}
          className="bg-foreground text-background hover:bg-foreground/85 focus-visible:ring-ring focus-visible:ring-offset-background inline-flex min-h-11 items-center rounded-lg px-4 font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          Stop impersonating
        </a>
      </div>
    </div>
  );
}
