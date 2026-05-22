import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const usePaymentLinkByTokenSpy = vi.fn();

vi.mock("@/lib/hooks/use-orders", () => ({
  usePaymentLinkByToken: () => usePaymentLinkByTokenSpy(),
}));

// Drive the auth store via setState - the page reads `isAuthenticated`
// and `_hasHydrated` selectors directly, not via the auth-guard hook
// (Slice 3a: page is public, no redirect on missing auth).
import { useAuthStore } from "@/lib/stores/auth";
import type { User } from "@/lib/stores/auth";

function setAuthState(opts: {
  user?: User | null;
  isAuthenticated?: boolean;
  hasHydrated?: boolean;
}): void {
  useAuthStore.setState({
    user: opts.user ?? null,
    isAuthenticated: opts.isAuthenticated ?? false,
    _hasHydrated: opts.hasHydrated ?? true,
  } as Parameters<typeof useAuthStore.setState>[0]);
}

import PayByTokenPage from "./page";

beforeEach(() => {
  usePaymentLinkByTokenSpy.mockReset();
  setAuthState({ hasHydrated: true, isAuthenticated: false, user: null });
});

// React 19's `use()` reads the promise's internal status/value to decide
// whether to suspend. A bare Promise.resolve() doesn't expose those, so
// the page would suspend forever in tests. Mark the promise fulfilled
// up-front so `use(params)` returns synchronously.
function paramsPromise(token: string): Promise<{ token: string }> {
  const value = { token };
  const p = Promise.resolve(value) as Promise<{ token: string }> & {
    status: string;
    value: { token: string };
  };
  p.status = "fulfilled";
  p.value = value;
  return p;
}

const activeLink = {
  id: "l1",
  orderId: "order-42",
  scheduleItemId: null,
  label: "Final balance",
  amountPesewas: 125_000,
  token: "abc",
  status: "active" as const,
  statusLabel: "Active",
  usedAt: null,
  createdAt: "2026-05-22",
  paymentId: null,
};

describe("PayByTokenPage", () => {
  it("renders a friendly state when the link is missing", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({ link: null, loading: false });
    render(<PayByTokenPage params={paramsPromise("missing")} />);
    expect(
      await screen.findByText(/this payment link is no longer valid/i)
    ).toBeInTheDocument();
  });

  it("renders the revoked state", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...activeLink,
        status: "revoked" as const,
        statusLabel: "Revoked",
      },
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("tok")} />);
    expect(
      await screen.findByText(/designer revoked this link/i)
    ).toBeInTheDocument();
  });

  it("renders the paid state", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...activeLink,
        status: "used" as const,
        statusLabel: "Paid",
        usedAt: "2026-05-22",
        paymentId: "p1",
      },
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("tok")} />);
    expect(await screen.findByText(/already been paid/i)).toBeInTheDocument();
  });

  it("renders the amount + Pay-now CTA for an active link", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    expect(await screen.findByText(/^Final balance$/i)).toBeInTheDocument();
    expect(screen.getByText(/GHS 1,250/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /pay now/i })).toHaveAttribute(
      "href",
      "/orders/order-42/pay"
    );
  });

  it("renders WITHOUT the AppShell for anonymous users (public chrome only)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Final balance$/i);
    // The AppShell test-id is only present when imported; we don't import
    // it anymore on this page. Belt-and-braces check.
    expect(screen.queryByTestId("app-shell")).toBeNull();
    // The public-chrome Nidlo wordmark is visible.
    expect(screen.getByText(/^Nidlo$/i)).toBeInTheDocument();
    expect(screen.getByText(/secure pay/i)).toBeInTheDocument();
  });

  it("shows the sign-in hint to anonymous viewers", async () => {
    setAuthState({ isAuthenticated: false, user: null, hasHydrated: true });
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    expect(await screen.findByTestId("anon-signin-hint")).toBeInTheDocument();
  });

  it("hides the sign-in hint for authenticated viewers", async () => {
    setAuthState({
      isAuthenticated: true,
      user: {
        id: "u1",
        firstName: "K",
        lastName: "M",
        otherNames: null,
        fullName: "K M",
        phone: "+233241111111",
        email: null,
        avatarUrl: null,
        city: null,
        isDesigner: false,
        isOnboarded: true,
        termsAcceptedVersion: null,
      } as User,
      hasHydrated: true,
    });
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Final balance$/i);
    expect(screen.queryByTestId("anon-signin-hint")).toBeNull();
  });
});
