import Echo from "laravel-echo";
import Pusher from "pusher-js";
import type { ChannelAuthorizationData } from "pusher-js/types/src/core/auth/options";
import { useAuthStore } from "@/lib/stores/auth";
import { ensureCsrfCookie, readXsrfCookie } from "@/lib/graphql/csrf";

// Make Pusher available globally for Echo
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).Pusher = Pusher;
}

let echoInstance: Echo<"reverb"> | null = null;

export function getEcho(): Echo<"reverb"> | null {
  if (typeof window === "undefined") return null;

  if (echoInstance) return echoInstance;

  const isAuthenticated = useAuthStore.getState().isAuthenticated;
  if (!isAuthenticated) return null;

  echoInstance = new Echo({
    broadcaster: "reverb",
    key: process.env.NEXT_PUBLIC_REVERB_APP_KEY ?? "",
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "localhost",
    wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 443),
    forceTLS: (process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http") === "https",
    enabledTransports: ["ws", "wss"],
    authEndpoint:
      (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(
        /\/graphql$/,
        ""
      ) + "/broadcasting/auth",
    auth: {
      headers: {
        Accept: "application/json",
      },
    },
    // Send session cookie with broadcasting auth requests
    authorizer: (channel: { name: string }) => ({
      authorize: (
        socketId: string,
        callback: (
          error: Error | null,
          data: ChannelAuthorizationData | null
        ) => void
      ) => {
        const authUrl =
          (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(
            /\/graphql$/,
            ""
          ) + "/broadcasting/auth";

        // Prime the CSRF cookie and send it back as X-XSRF-TOKEN, like every
        // other session request, and treat a refused auth as an error rather
        // than handing the refusal body to Pusher as if it were a signature.
        ensureCsrfCookie()
          .catch(() => undefined)
          .then(() => {
            const xsrf = readXsrfCookie();
            return fetch(authUrl, {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                ...(xsrf ? { "X-XSRF-TOKEN": xsrf } : {}),
              },
              body: JSON.stringify({
                socket_id: socketId,
                channel_name: channel.name,
              }),
            });
          })
          .then((response) => {
            if (!response.ok) {
              throw new Error(`Channel auth refused: ${response.status}`);
            }
            return response.json();
          })
          .then((data: ChannelAuthorizationData) => callback(null, data))
          .catch((error) =>
            callback(
              error instanceof Error ? error : new Error(String(error)),
              null
            )
          );
      },
    }),
  });

  return echoInstance;
}

export function disconnectEcho(): void {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
}
