import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const registerToken = vi.hoisted(() => vi.fn());

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [registerToken],
  useQuery: () => ({ data: undefined }),
}));
vi.mock("firebase/messaging", () => ({
  getToken: vi.fn().mockResolvedValue("token-1"),
  onMessage: vi.fn(() => vi.fn()),
}));
vi.mock("@/lib/firebase", () => ({
  firebaseConfig: {},
  getFirebaseMessaging: () => ({}),
}));
vi.mock("sonner", () => ({ toast: vi.fn() }));

async function renderPush(permission: NotificationPermission) {
  vi.stubGlobal("Notification", { permission });
  const { usePushNotifications } = await import("./use-push-notifications");
  return renderHook(({ enabled }) => usePushNotifications(enabled), {
    initialProps: { enabled: true },
  });
}

beforeEach(() => {
  vi.resetModules();
  registerToken.mockReset().mockResolvedValue({});
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_VAPID_KEY", "vapid");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("usePushNotifications", () => {
  it("registers the device once while signed in, and again after a new sign-in", async () => {
    const { rerender } = await renderPush("granted");
    await waitFor(() => expect(registerToken).toHaveBeenCalledTimes(1));
    expect(registerToken).toHaveBeenCalledWith({
      variables: { token: "token-1" },
    });

    rerender({ enabled: true });
    expect(registerToken).toHaveBeenCalledTimes(1);

    rerender({ enabled: false });
    rerender({ enabled: true });
    await waitFor(() => expect(registerToken).toHaveBeenCalledTimes(2));
  });

  it("does not register a device that hasn't allowed notifications", async () => {
    await renderPush("default");
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(registerToken).not.toHaveBeenCalled();
  });
});
