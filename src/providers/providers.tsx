"use client";

import dynamic from "next/dynamic";
import { ApolloProvider } from "@apollo/client/react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { apolloClient } from "@/lib/graphql/client";
import { AuthProvider } from "@/providers/auth-provider";
import { AppSplash } from "@/components/shared/app-splash";
import { ImpersonationBanner } from "@/components/shared/impersonation-banner";
import { MaintenanceBanner } from "@/components/shared/maintenance-banner";
import { TourProvider } from "@/lib/tour/tour-provider";
import { RealtimeProvider } from "@/providers/realtime-context";

// The realtime connection drags in laravel-echo, pusher-js, Firebase
// Messaging and several Apollo queries. Guests on /, /auth, /terms, /privacy
// don't need any of it, so the connector loads lazily in the browser only.
// It renders nothing: page bodies are wrapped by the plain RealtimeProvider
// and stay in the server-rendered HTML.
const RealtimeConnector = dynamic(
  () =>
    import("@/providers/realtime-provider").then((m) => ({
      default: m.RealtimeConnector,
    })),
  { ssr: false, loading: () => null }
);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ApolloProvider client={apolloClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        {/* Social login is disabled (see SOCIAL_LOGIN_ENABLED in
            auth/phone/phone-form.tsx). GoogleAuthProvider was pulling
            @react-oauth/google + the Google GSI loader into every route's
            initial bundle for nothing. Re-wrap the tree in
            <GoogleAuthProvider> from "@/providers/google-oauth-provider"
            when re-enabling social login. */}
        <AuthProvider>
          <AppSplash />
          {/* QA-AD-OPS-011: sticky red banner during a coordinated
                deploy. Polls /api/system/maintenance every 30s, so a
                flip on the admin panel reaches every open PWA tab
                inside half a minute. No-op when the flag is off. */}
          <MaintenanceBanner />
          {/* QA-AD-USER-012: sticky banner shown only when the
                active session is an admin impersonation. No-op for
                normal sessions; does not affect layout flow. */}
          <ImpersonationBanner />
          <RealtimeProvider>
            {children}
            <RealtimeConnector />
          </RealtimeProvider>
          <TourProvider />
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </ThemeProvider>
    </ApolloProvider>
  );
}
