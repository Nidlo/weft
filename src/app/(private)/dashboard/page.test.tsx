import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const useAuthGuardSpy = vi.fn();
const useOrdersSpy = vi.fn();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useOrders: (...args: unknown[]) => useOrdersSpy(...args),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

vi.mock("@/components/order/order-card", () => ({
  OrderCard: ({ order }: { order: { id: string } }) => (
    <div data-testid="order-card">{order.id}</div>
  ),
}));

vi.mock("@/components/shared/share-buttons", () => ({
  ShareButtons: () => <div data-testid="share-buttons" />,
}));

vi.mock("@/components/earnings/designer-earnings-panel", () => ({
  DesignerEarningsPanel: () => <div data-testid="designer-earnings-panel" />,
}));

import DashboardPage from "./page";

const CLIENT_USER = {
  id: "u-1",
  firstName: "Adwoa",
  lastName: "Mensah",
  fullName: "Adwoa Mensah",
  isDesigner: false,
  isOnboarded: true,
  designerProfile: null,
};

const ALL_DONE_CHECKLIST = {
  avatar: true,
  bio: true,
  portfolio: true,
  specializations: true,
  pricing: true,
  city: true,
  ordersCompleted: true,
};

const DESIGNER_USER = {
  id: "u-2",
  firstName: "Kojo",
  lastName: "Atelier",
  fullName: "Kojo Atelier",
  isDesigner: true,
  isOnboarded: true,
  designerProfile: {
    slug: "kojo-atelier",
    profileViewsThisWeek: 12,
    profileViewsCount: 240,
    ratingAvg: 4.6,
    totalReviews: 17,
    profileCompleteness: 100,
    profileCompletenessChecklist: ALL_DONE_CHECKLIST,
  },
};

const DESIGNER_USER_NO_REVIEWS = {
  ...DESIGNER_USER,
  id: "u-3",
  designerProfile: {
    ...DESIGNER_USER.designerProfile,
    ratingAvg: 0,
    totalReviews: 0,
  },
};

const DESIGNER_USER_PARTIAL = {
  ...DESIGNER_USER,
  id: "u-4",
  designerProfile: {
    ...DESIGNER_USER.designerProfile,
    profileCompleteness: 35,
    profileCompletenessChecklist: {
      avatar: true,
      bio: false,
      portfolio: false,
      specializations: true,
      pricing: false,
      city: true,
      ordersCompleted: false,
    },
  },
};

beforeEach(() => {
  useAuthGuardSpy.mockReset();
  useOrdersSpy.mockReset();
  useOrdersSpy.mockReturnValue({ orders: [] });
});

describe("DashboardPage", () => {
  it("shows the loading skeleton when the auth guard isn't ready", () => {
    useAuthGuardSpy.mockReturnValue({ user: null, isReady: false });
    const { container } = render(<DashboardPage />);
    expect(
      container.querySelectorAll("[data-slot=skeleton]").length
    ).toBeGreaterThan(0);
  });

  it("renders the client dashboard for non-designer users", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<DashboardPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /welcome, adwoa/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /find a designer/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/three steps from idea to wardrobe/i)
    ).toBeInTheDocument();
  });

  it("renders the designer dashboard for designer users", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<DashboardPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /welcome, kojo/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/active orders/i)).toBeInTheDocument();
    expect(screen.getByText(/profile views/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /share your profile/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/240/)).toBeInTheDocument();
  });

  it("links the designer's profile via the shared profile URL", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<DashboardPage />);
    // The host is whatever jsdom produces - assert the slug is rendered.
    expect(screen.getByText(/\/designer\/kojo-atelier/)).toBeInTheDocument();
  });

  it("renders the real rating value + total reviews on the Rating tile", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<DashboardPage />);
    // 4.6 stars, 17 reviews. The tile no longer hardcodes "-" + "No reviews yet".
    expect(screen.getByText("4.6")).toBeInTheDocument();
    expect(screen.getByText(/17/)).toBeInTheDocument();
    expect(screen.queryByText(/no reviews yet/i)).not.toBeInTheDocument();
  });

  it("keeps the empty-state copy when the designer has zero reviews", () => {
    useAuthGuardSpy.mockReturnValue({
      user: DESIGNER_USER_NO_REVIEWS,
      isReady: true,
    });
    render(<DashboardPage />);
    expect(screen.getByText(/no reviews yet/i)).toBeInTheDocument();
  });

  it("wraps the Rating tile in a link to the public reviews anchor", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<DashboardPage />);
    const link = screen.getByRole("link", {
      name: /rating.*view all reviews/i,
    });
    expect(link).toHaveAttribute("href", "/designer/kojo-atelier#reviews");
  });

  it("hides the Complete-your-profile section when the score is at or above 90", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<DashboardPage />);
    expect(
      screen.queryByRole("heading", { name: /complete your profile/i })
    ).not.toBeInTheDocument();
  });

  it("lists only the missing checklist items when the profile isn't complete", () => {
    useAuthGuardSpy.mockReturnValue({
      user: DESIGNER_USER_PARTIAL,
      isReady: true,
    });
    render(<DashboardPage />);
    expect(
      screen.getByRole("heading", { name: /complete your profile/i })
    ).toBeInTheDocument();
    // 35/100 visible.
    expect(screen.getByText(/35/)).toBeInTheDocument();

    // Items the designer has done don't appear in the missing list.
    expect(screen.queryByText(/add a profile photo/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/pick your specializations/i)
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/add your city/i)).not.toBeInTheDocument();

    // Items still false ARE listed.
    expect(screen.getByText(/write a short bio/i)).toBeInTheDocument();
    expect(
      screen.getByText(/upload at least three portfolio images/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/set your price range/i)).toBeInTheDocument();
  });

  it("offers a new client a way to start their first commission", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrdersSpy.mockReturnValue({ orders: [], loading: false });
    render(<DashboardPage />);
    expect(
      screen.getByRole("link", { name: "Start a commission" })
    ).toHaveAttribute("href", "/search");
  });

  it("hides the first-commission card while orders load or once the client has one", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrdersSpy.mockReturnValue({ orders: [], loading: true });
    const { rerender } = render(<DashboardPage />);
    expect(
      screen.queryByRole("link", { name: "Start a commission" })
    ).not.toBeInTheDocument();

    useOrdersSpy.mockReturnValue({
      orders: [{ id: "o-1", status: "pending" }],
      loading: false,
    });
    rerender(<DashboardPage />);
    expect(
      screen.queryByRole("link", { name: "Start a commission" })
    ).not.toBeInTheDocument();
  });

  it("tags pending orders on the Active orders card as a warning", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    useOrdersSpy.mockReturnValue({
      orders: [{ id: "o-1", status: "pending" }],
      loading: false,
    });
    render(<DashboardPage />);
    expect(screen.getByText("1 pending")).toHaveAttribute(
      "data-variant",
      "warning"
    );
  });
});
