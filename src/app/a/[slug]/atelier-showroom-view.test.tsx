import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import type { GqlAtelierShowroom } from "@/types/graphql";

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={src} alt={alt} />;
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock("@/components/shared/save-button", () => ({
  SaveButton: ({ kind, id }: { kind: string; id: string }) => (
    <div data-testid="save-button">{`${kind}:${id}`}</div>
  ),
}));

import { AtelierShowroomView } from "./atelier-showroom-view";

const atelier: GqlAtelierShowroom = {
  id: "a1",
  name: "Kente House",
  slug: "kente-house",
  description: "Bridal and kente",
  logoUrl: null,
  city: "Accra",
  countryCode: "GH",
  isAcceptingOrders: true,
  members: [
    {
      displayName: "Ama Owusu",
      avatarUrl: null,
      designerSlug: "ama",
      isOwner: true,
    },
    {
      displayName: "Kojo Mensah",
      avatarUrl: null,
      designerSlug: "kojo",
      isOwner: false,
    },
  ],
  portfolio: [
    {
      url: "https://ik.imagekit.io/nidlo/kaba.jpg",
      thumbnailUrl: null,
      caption: "Kaba",
    },
  ],
  ratingAvg: 4.5,
  totalReviews: 2,
  reviews: [
    {
      id: "r1",
      orderId: "o1",
      reviewerId: "c1",
      designerId: "u1",
      rating: 5,
      comment: "Beautiful work",
      photos: null,
      designerResponse: null,
      designerRespondedAt: null,
      createdAt: "2026-12-01T10:00:00Z",
      reviewer: {
        id: "c1",
        firstName: "Esi",
        lastName: null,
        fullName: "Esi",
        avatarUrl: null,
      },
    },
  ],
};

describe("AtelierShowroomView", () => {
  it("shows the atelier, its team, work and reviews", () => {
    render(<AtelierShowroomView atelier={atelier} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Kente House" })
    ).toBeInTheDocument();
    expect(screen.getByText("Accra")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /kojo mensah/i })).toHaveAttribute(
      "href",
      "/designer/kojo"
    );
    expect(screen.getByAltText("Kaba")).toBeInTheDocument();
    expect(screen.getByText("Beautiful work")).toBeInTheDocument();
  });

  it("starts an order with the atelier through its owner", () => {
    render(<AtelierShowroomView atelier={atelier} />);

    expect(
      screen.getByRole("link", { name: "Start an order" })
    ).toHaveAttribute("href", "/blueprint?designer=ama&atelier=a1");
  });

  it("offers to save the atelier", () => {
    render(<AtelierShowroomView atelier={atelier} />);

    expect(screen.getByTestId("save-button")).toHaveTextContent("atelier:a1");
  });

  it("says when the atelier is not taking orders", () => {
    render(
      <AtelierShowroomView atelier={{ ...atelier, isAcceptingOrders: false }} />
    );

    expect(
      screen.queryByRole("link", { name: "Start an order" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Not taking new orders right now.")
    ).toBeInTheDocument();
  });

  it("says when an atelier on vacation is back", () => {
    render(
      <AtelierShowroomView
        atelier={{ ...atelier, isAcceptingOrders: false, backOn: "2027-01-12" }}
      />
    );

    expect(
      screen.getByText("Away right now. Back on 12 Jan.")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Start an order" })
    ).not.toBeInTheDocument();
  });
});
