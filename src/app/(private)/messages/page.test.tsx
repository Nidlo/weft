import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";

const { channel, echo } = vi.hoisted(() => {
  const channel = { listen: vi.fn(), stopListening: vi.fn() };
  return { channel, echo: { private: vi.fn(() => channel) } };
});

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ user: { id: "u1" }, isReady: true }),
}));
vi.mock("@/lib/hooks/use-messages", () => ({
  useConversations: () => ({
    conversations: [],
    loading: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("@/providers/realtime-provider", () => ({
  useRealtime: () => ({ echo }),
}));
vi.mock("@/lib/hooks/use-echo-reconnect", () => ({
  useEchoReconnect: () => undefined,
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import MessagesPage from "./page";

describe("MessagesPage realtime listener", () => {
  it("removes only its own listener from the shared user channel", () => {
    const { unmount } = render(<MessagesPage />);
    const handler = channel.listen.mock.calls[0][1];

    unmount();

    expect(channel.stopListening).toHaveBeenCalledWith(
      ".message.sent",
      handler
    );
  });
});
