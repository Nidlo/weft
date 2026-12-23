import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

import { MessageBubble } from "./message-bubble";
import type { GqlMessage } from "@/types/graphql";

function message(overrides: Partial<GqlMessage> = {}): GqlMessage {
  return {
    id: "m-1",
    conversationId: "c-1",
    senderId: "u-1",
    body: "Is Friday fine for the fitting?",
    mediaUrl: null,
    mediaType: null,
    readAt: null,
    createdAt: "2026-05-07T10:00:00Z",
    sender: {
      id: "u-1",
      firstName: "Adwoa",
      lastName: "Mensah",
      fullName: "Adwoa Mensah",
      avatarUrl: null,
    },
    ...overrides,
  } as GqlMessage;
}

describe("MessageBubble", () => {
  it("announces Sent on my unread message", () => {
    render(<MessageBubble message={message()} isOwn showReadReceipt />);
    expect(screen.getByText(/friday fine/i)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Sent" })).toBeInTheDocument();
  });

  it("announces Read once the other side has read it", () => {
    render(
      <MessageBubble
        message={message({ readAt: "2026-05-07T10:05:00Z" })}
        isOwn
        showReadReceipt
      />
    );
    expect(screen.getByRole("img", { name: "Read" })).toBeInTheDocument();
  });

  it("shows no receipt on their message", () => {
    render(<MessageBubble message={message()} isOwn={false} />);
    expect(screen.queryByRole("img", { name: /sent|read/i })).toBeNull();
  });

  it("opens a photo message through a labelled button", () => {
    render(
      <MessageBubble
        message={message({
          body: null,
          mediaUrl: "https://ik.imagekit.io/x/y.jpg",
          mediaType: "image",
        })}
        isOwn={false}
      />
    );
    expect(
      screen.getByRole("button", { name: /view photo full size/i })
    ).toBeInTheDocument();
  });
});
