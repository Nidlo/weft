import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";

const { channel, echo, refetch, conversations } = vi.hoisted(() => {
  const channel = { listen: vi.fn(), stopListening: vi.fn() };
  channel.listen.mockReturnValue(channel);
  return {
    channel,
    echo: { private: vi.fn(() => channel), leave: vi.fn() },
    refetch: vi.fn(),
    conversations: [] as unknown[],
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));
vi.mock("@apollo/client/react", () => ({
  useQuery: () => ({ data: { myConversations: conversations } }),
}));
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ user: { id: "u1" }, isReady: true }),
}));
vi.mock("@/lib/hooks/use-messages", () => ({
  useConversationMessages: () => ({
    messages: [
      {
        id: "m1",
        conversationId: "team-1",
        senderId: "u2",
        body: "Bodice is done",
        mediaUrl: null,
        mediaType: null,
        readAt: null,
        createdAt: new Date().toISOString(),
        sender: { id: "u2", firstName: "Kofi", fullName: "Kofi Boateng" },
      },
    ],
    hasMore: false,
    loading: false,
    loadMore: vi.fn(),
    refetch,
  }),
  useMarkMessagesRead: () => ({ markRead: vi.fn() }),
  useSendMessage: () => ({ sendMessage: vi.fn(), loading: false }),
}));
vi.mock("@/providers/realtime-context", () => ({
  useRealtime: () => ({ echo }),
}));
vi.mock("@/lib/hooks/use-echo-reconnect", () => ({
  useEchoReconnect: () => undefined,
}));
vi.mock("@/components/messages/chat-input", () => ({
  ChatInput: () => null,
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import ChatPage from "./page";

function resolved<T>(value: T): Promise<T> {
  return Object.assign(Promise.resolve(value), {
    status: "fulfilled",
    value,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  channel.listen.mockReturnValue(channel);
  Element.prototype.scrollIntoView = vi.fn();
  conversations.length = 0;
  conversations.push({
    id: "team-1",
    orderId: "order-1",
    kind: "team",
    designerId: "u3",
    clientId: null,
    client: null,
    designer: { id: "u3", fullName: "Kente House" },
    lastMessageAt: null,
    latestMessage: null,
    unreadCount: 0,
    order: {
      id: "order-1",
      blueprint: { garment_type: "kaba" },
      status: "sewing",
    },
  });
});

describe("ChatPage team thread", () => {
  it("shows the Team header and who sent each message", () => {
    render(<ChatPage params={resolved({ conversationId: "team-1" })} />);

    expect(screen.getByText("Team")).toBeInTheDocument();
    expect(screen.getByText("Kofi Boateng")).toBeInTheDocument();
  });

  it("listens on the user's own channel, not the conversation channel", () => {
    const { unmount } = render(
      <ChatPage params={resolved({ conversationId: "team-1" })} />
    );

    expect(echo.private).toHaveBeenCalledWith("user.u1");
    expect(echo.private).not.toHaveBeenCalledWith("conversation.team-1");

    const handler = channel.listen.mock.calls[0][1];
    act(() => handler({ conversationId: "other", senderId: "u2" }));
    expect(refetch).not.toHaveBeenCalled();
    act(() => handler({ conversationId: "team-1", senderId: "u2" }));
    expect(refetch).toHaveBeenCalledTimes(1);

    unmount();
    expect(channel.stopListening).toHaveBeenCalledWith(
      ".message.sent",
      handler
    );
    expect(echo.leave).not.toHaveBeenCalled();
  });
});

describe("ChatPage vacation notice", () => {
  const openAs = (conversation: object) => {
    conversations[0] = {
      ...(conversations[0] as object),
      kind: "client",
      designerBackOn: "2027-01-12",
      designer: { id: "u3", firstName: "Ama", fullName: "Ama Owusu" },
      client: { id: "u1", firstName: "Efua", fullName: "Efua Asante" },
      clientId: "u1",
      ...conversation,
    };
    render(<ChatPage params={resolved({ conversationId: "team-1" })} />);
  };

  it("tells the client when the designer is back", () => {
    openAs({});

    expect(
      screen.getByText("Ama is away. Back on 12 Jan. You can still write.")
    ).toBeInTheDocument();
  });

  it.each([
    ["the designer", { designerId: "u1", clientId: "u9" }],
    ["a team chat", { kind: "team", clientId: null }],
    ["a client whose designer is here", { designerBackOn: null }],
  ])("shows nothing to %s", (_, conversation) => {
    openAs(conversation);

    expect(screen.queryByText(/is away/)).not.toBeInTheDocument();
  });
});
