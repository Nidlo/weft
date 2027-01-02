"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { getToken, onMessage } from "firebase/messaging";
import { toast } from "sonner";
import { firebaseConfig, getFirebaseMessaging } from "@/lib/firebase";
import { REGISTER_FCM_TOKEN } from "@/lib/graphql/mutations/notification";
import { NOTIFICATION_MATRIX } from "@/lib/graphql/queries/notification";
import { useNotificationsStore } from "@/lib/stores/notifications";
import { isInQuietHours } from "@/lib/utils/quiet-hours";
import type {
  NotificationMatrixData,
  RegisterFcmTokenData,
} from "@/types/graphql";

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
const PUSH_CHANNEL_NAME = "nidlo:push:dedupe";
// Cap the dedupe set so it doesn't grow unbounded over a long session.
const DEDUPE_MAX = 200;
// localStorage flag so we never re-prompt after the user explicitly chose.
const PROMPT_FLAG = "nidlo:push:prompted";

export type PushPermissionState =
  | "unsupported"
  | "default"
  | "granted"
  | "denied";

function readPermissionState(): PushPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission as PushPermissionState;
}

async function registerForPushImpl(
  registerToken: (vars: { variables: { token: string } }) => Promise<unknown>
): Promise<void> {
  if (typeof window === "undefined") return;
  if (!VAPID_KEY) {
    // L-6 - tagged warning so a deployed environment without push config
    // is at least visible in DevTools / production log forwarding.
    // Without a Sentry SDK on the frontend this is the loudest signal
    // we can give without breaking the user's session.
    console.warn(
      "[nidlo:push] NEXT_PUBLIC_FIREBASE_VAPID_KEY is not set; push notifications will not register on this device."
    );
    return;
  }
  const messaging = getFirebaseMessaging();
  if (!messaging) return;
  try {
    const swRegistration = await registerServiceWorker();
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: swRegistration,
    });
    if (!token) {
      console.warn(
        "[nidlo:push] FCM getToken returned null; permission may be revoked or the SW may have failed to register."
      );
      return;
    }
    await registerToken({ variables: { token } });
  } catch (err) {
    console.warn("[nidlo:push] Failed to register FCM token:", err);
  }
}

/**
 * Lightweight companion hook for surfaces that need the prompt UI but
 * MUST NOT mount a second `onMessage` listener (RealtimeProvider already
 * owns the singleton listener).
 */
export function usePushPermission() {
  const [registerToken] = useMutation<RegisterFcmTokenData>(REGISTER_FCM_TOKEN);
  const [permission, setPermission] =
    useState<PushPermissionState>(readPermissionState);

  const requestPermission =
    useCallback(async (): Promise<PushPermissionState> => {
      if (typeof window === "undefined" || !("Notification" in window)) {
        return "unsupported";
      }
      try {
        const result =
          (await Notification.requestPermission()) as PushPermissionState;
        setPermission(result);
        try {
          localStorage.setItem(PROMPT_FLAG, "1");
        } catch {
          // Storage may be unavailable in private mode - non-fatal.
        }
        if (result === "granted") {
          await registerForPushImpl(registerToken);
        }
        return result;
      } catch {
        return readPermissionState();
      }
    }, [registerToken]);

  const shouldPromptUi =
    permission === "default" &&
    typeof window !== "undefined" &&
    !!VAPID_KEY &&
    (() => {
      try {
        return localStorage.getItem(PROMPT_FLAG) !== "1";
      } catch {
        return true;
      }
    })();

  return { permission, shouldPromptUi, requestPermission };
}

async function registerServiceWorker(): Promise<
  ServiceWorkerRegistration | undefined
> {
  if (!("serviceWorker" in navigator)) return undefined;

  // Pass the Firebase config as query params so the SW can initialize
  // Firebase Messaging for background push handling (see public/firebase-messaging-sw.js).
  const params = new URLSearchParams({
    apiKey: firebaseConfig.apiKey ?? "",
    projectId: firebaseConfig.projectId ?? "",
    messagingSenderId: firebaseConfig.messagingSenderId ?? "",
    appId: firebaseConfig.appId ?? "",
  });

  return navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?${params.toString()}`
  );
}

/**
 * Owned by `RealtimeProvider`. This hook is the sole owner of the
 * `onMessage` foreground listener and the BroadcastChannel dedupe. Surfaces
 * that need to drive the permission prompt should use `usePushPermission`.
 */
export function usePushNotifications(enabled: boolean) {
  const [registerToken] = useMutation<RegisterFcmTokenData>(REGISTER_FCM_TOKEN);
  const incrementUnread = useNotificationsStore((s) => s.incrementUnread);
  const registered = useRef(false);

  // Read quiet-hours from cache so we can suppress in-app toasts during the
  // user's window. The prefs page writes them via `updateQuietHours`. `cache-first` is fine because the
  // mutation refetches the query.
  const { data: prefsData } = useQuery<NotificationMatrixData>(
    NOTIFICATION_MATRIX,
    { skip: !enabled, fetchPolicy: "cache-first" }
  );
  const quietHoursStart =
    prefsData?.notificationMatrix?.quietHoursStart ?? null;
  const quietHoursEnd = prefsData?.notificationMatrix?.quietHoursEnd ?? null;

  // If the user already granted permission in a prior session, register the
  // device token silently - no prompt UI needed. Signing out removes the
  // device on the server, so the next sign-in has to register it again.
  useEffect(() => {
    if (!enabled) {
      registered.current = false;
      return;
    }
    if (registered.current) return;
    if (readPermissionState() !== "granted") return;
    registered.current = true;
    registerForPushImpl(registerToken);
  }, [enabled, registerToken]);

  // Watch the OS permission state. If a user denies notifications and then
  // re-grants them later, the registration flag must reset so the silent
  // re-registration effect above will fire again on the next render. Without
  // this, the user would have to fully reload the app for pushes to start
  // working again.
  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === "undefined" || !navigator.permissions) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    navigator.permissions
      .query({ name: "notifications" as PermissionName })
      .then((status) => {
        if (cancelled) return;
        const onChange = (): void => {
          if (status.state !== "granted") {
            registered.current = false;
          }
        };
        status.addEventListener("change", onChange);
        cleanup = () => status.removeEventListener("change", onChange);
      })
      .catch(() => {
        // Some browsers (older Safari) don't expose Permissions API for
        // notifications. The user can still trigger re-registration via
        // the explicit prompt path; this is a best-effort enhancement.
      });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (!VAPID_KEY) return;

    const messaging = getFirebaseMessaging();
    if (!messaging) return;

    // Cross-tab dedupe: when a foreground push arrives, broadcast its id so
    // sibling tabs skip showing the same toast / double-incrementing the
    // unread badge. The set caps to DEDUPE_MAX entries (FIFO) to bound memory.
    const handled = new Set<string>();
    const remember = (id: string) => {
      handled.add(id);
      if (handled.size > DEDUPE_MAX) {
        const first = handled.values().next().value;
        if (first !== undefined) handled.delete(first);
      }
    };

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(PUSH_CHANNEL_NAME)
        : null;

    if (channel) {
      channel.onmessage = (e: MessageEvent<{ id?: string }>) => {
        if (e.data?.id) remember(e.data.id);
      };
    }

    // Listen for foreground messages
    const unsubscribe = onMessage(messaging, (payload) => {
      const id = payload.messageId ?? null;
      if (id && handled.has(id)) return;
      if (id) {
        remember(id);
        channel?.postMessage({ id });
      }

      // Honor user's quiet hours: still increment the unread badge so the
      // notification surfaces on next open, but don't fire a toast that would
      // pop on screen / emit a system sound during the quiet window.
      const quiet = isInQuietHours(quietHoursStart, quietHoursEnd);
      const { title, body } = payload.notification ?? {};
      if (title && !quiet) {
        toast(title, { description: body });
      }
      incrementUnread();
    });

    return () => {
      unsubscribe();
      channel?.close();
    };
  }, [enabled, incrementUnread, quietHoursStart, quietHoursEnd]);
}
