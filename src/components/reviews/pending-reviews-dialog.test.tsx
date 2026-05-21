import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const useQuerySpy = vi.fn<(...args: unknown[]) => unknown>();
const pushSpy = vi.fn<(href: string) => void>();
const pathnameRef = { current: "/dashboard" };

vi.mock("@apollo/client/react", () => ({
  useQuery: (...args: unknown[]) => useQuerySpy(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushSpy }),
  usePathname: () => pathnameRef.current,
}));

import { useAuthStore } from "@/lib/stores/auth";
import type { User } from "@/lib/stores/auth";
import { PendingReviewsDialog } from "./pending-reviews-dialog";

function setAuth(authed: boolean): void {
  useAuthStore.setState({
    user: authed
      ? ({ id: "u-1", firstName: "K", lastName: "M" } as User)
      : null,
    isAuthenticated: authed,
    _hasHydrated: true,
  } as Parameters<typeof useAuthStore.setState>[0]);
}

const ORDERS = [
  {
    id: "order-1",
    deliveredAt: "2026-05-15T00:00:00Z",
    designer: {
      id: "d-1",
      fullName: "Adwoa Studio",
      designerProfile: { displayName: "Adwoa Studio", slug: "adwoa" },
    },
  },
];

beforeEach(() => {
  useQuerySpy.mockReset();
  pushSpy.mockReset();
  pathnameRef.current = "/dashboard";
  window.localStorage.clear();
  setAuth(true);
  useQuerySpy.mockReturnValue({ data: { pendingReviews: ORDERS } });
});

describe("PendingReviewsDialog", () => {
  it("renders the list of pending reviews when authed + not dismissed", () => {
    render(<PendingReviewsDialog />);
    expect(screen.getByText(/share your review/i)).toBeInTheDocument();
    expect(screen.getByText("Adwoa Studio")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /review now/i })
    ).toBeInTheDocument();
  });

  it("hides itself when the user is not authenticated", () => {
    setAuth(false);
    render(<PendingReviewsDialog />);
    expect(screen.queryByText(/share your review/i)).not.toBeInTheDocument();
  });

  it("hides itself on the order detail route (already auto-prompts there)", () => {
    pathnameRef.current = "/orders/order-1";
    render(<PendingReviewsDialog />);
    expect(screen.queryByText(/share your review/i)).not.toBeInTheDocument();
  });

  it("hides itself on payment / checkout routes", () => {
    pathnameRef.current = "/payment/123";
    render(<PendingReviewsDialog />);
    expect(screen.queryByText(/share your review/i)).not.toBeInTheDocument();
  });

  it("hides itself when there are no pending reviews", () => {
    useQuerySpy.mockReturnValue({ data: { pendingReviews: [] } });
    render(<PendingReviewsDialog />);
    expect(screen.queryByText(/share your review/i)).not.toBeInTheDocument();
  });

  it("stores a 24h dismiss flag and closes when 'Maybe later' is clicked", () => {
    render(<PendingReviewsDialog />);
    fireEvent.click(screen.getByRole("button", { name: /maybe later/i }));
    expect(
      window.localStorage.getItem("nidlo:pending-reviews-dismissed-at")
    ).not.toBeNull();
    expect(screen.queryByText(/share your review/i)).not.toBeInTheDocument();
  });

  it("routes to /orders/:id?review=1 when 'Review now' is clicked", () => {
    render(<PendingReviewsDialog />);
    fireEvent.click(screen.getByRole("button", { name: /review now/i }));
    expect(pushSpy).toHaveBeenCalledWith("/orders/order-1?review=1");
  });

  it("stays closed when the dismiss flag is fresh (<24h)", () => {
    window.localStorage.setItem(
      "nidlo:pending-reviews-dismissed-at",
      String(Date.now() - 1000)
    );
    render(<PendingReviewsDialog />);
    expect(screen.queryByText(/share your review/i)).not.toBeInTheDocument();
  });

  it("opens again once the dismiss flag is older than 24h", () => {
    window.localStorage.setItem(
      "nidlo:pending-reviews-dismissed-at",
      String(Date.now() - 25 * 60 * 60 * 1000)
    );
    render(<PendingReviewsDialog />);
    expect(screen.getByText(/share your review/i)).toBeInTheDocument();
  });
});
