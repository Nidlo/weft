import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const usePaymentLinkByTokenSpy = vi.fn();
const initiatePaymentByLinkSpy = vi.fn();
const useInitiatePaymentByLinkSpy = vi.fn(() => ({
  initiatePaymentByLink: initiatePaymentByLinkSpy,
  loading: false,
  error: undefined,
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  usePaymentLinkByToken: () => usePaymentLinkByTokenSpy(),
}));

vi.mock("@/lib/hooks/use-payments", () => ({
  useInitiatePaymentByLink: () => useInitiatePaymentByLinkSpy(),
}));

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
  initiatePaymentByLinkSpy.mockReset();
  useInitiatePaymentByLinkSpy.mockClear();
  setAuthState({ isAuthenticated: false, user: null, hasHydrated: true });
  // jsdom doesn't navigate; stub assignment so the redirect doesn't throw.
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...window.location, href: "http://localhost/" },
    writable: true,
  });
});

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
  label: "Deposit",
  amountPesewas: 50_000,
  token: "abc",
  status: "active" as const,
  statusLabel: "Active",
  usedAt: null,
  createdAt: "2026-05-22",
  paymentId: null,
};

describe("PayByTokenPage (Slice 6 hosted-link redirect)", () => {
  it("renders missing / revoked / used states (link guards)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({ link: null, loading: false });
    const { unmount } = render(<PayByTokenPage params={paramsPromise("m1")} />);
    expect(
      await screen.findByText(/this payment link is no longer valid/i)
    ).toBeInTheDocument();
    unmount();

    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...activeLink,
        status: "revoked" as const,
        statusLabel: "Revoked",
      },
      loading: false,
    });
    const { unmount: u2 } = render(
      <PayByTokenPage params={paramsPromise("rev")} />
    );
    expect(
      await screen.findByText(/designer revoked this link/i)
    ).toBeInTheDocument();
    u2();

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
    render(<PayByTokenPage params={paramsPromise("used")} />);
    expect(await screen.findByText(/already been paid/i)).toBeInTheDocument();
  });

  it("renders the amount + Pay-now button for an active link", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    expect(await screen.findByText(/^Deposit$/)).toBeInTheDocument();
    expect(screen.getByText(/GHS 500/)).toBeInTheDocument();
    expect(screen.getByTestId("pay-now-btn")).toHaveTextContent(/pay now/i);
  });

  it("calls initiatePaymentByLink with the token + callbackUrl + redirectUrl on click", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    initiatePaymentByLinkSpy.mockResolvedValue({
      payment: { reference: "ref-1" },
      authorizationUrl: "https://pos.moolre.com/abc123",
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    fireEvent.click(await screen.findByTestId("pay-now-btn"));

    await waitFor(() => {
      expect(initiatePaymentByLinkSpy).toHaveBeenCalledTimes(1);
    });
    const call = initiatePaymentByLinkSpy.mock.calls[0][0];
    expect(call.token).toBe("abc");
    expect(call.callbackUrl).toContain("/api/webhooks/moolre");
    expect(call.redirectUrl).toContain("/pay/abc/done");
  });

  it("redirects to the authorizationUrl returned by the BE", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    initiatePaymentByLinkSpy.mockResolvedValue({
      payment: { reference: "ref-1" },
      authorizationUrl: "https://pos.moolre.com/test-redirect-target",
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    fireEvent.click(await screen.findByTestId("pay-now-btn"));

    await waitFor(() => {
      expect(window.location.href).toBe(
        "https://pos.moolre.com/test-redirect-target"
      );
    });
  });

  it("surfaces a friendly error when the BE returns no authorizationUrl", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    initiatePaymentByLinkSpy.mockResolvedValue({
      payment: { reference: "ref-1" },
      authorizationUrl: null,
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    fireEvent.click(await screen.findByTestId("pay-now-btn"));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        /didn't return a checkout url/i
      );
    });
  });

  it("surfaces a friendly error when the mutation rejects (e.g. throttle)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    initiatePaymentByLinkSpy.mockRejectedValue({
      graphQLErrors: [
        {
          message:
            "Rate limit for Mutation.initiatePaymentByLink exceeded. Try again later.",
        },
      ],
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    fireEvent.click(await screen.findByTestId("pay-now-btn"));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/rate limit/i);
    });
  });

  it("hides the in-app sign-in hint for authenticated viewers", async () => {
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
    await screen.findByText(/^Deposit$/);
    expect(screen.queryByTestId("anon-no-signin-hint")).toBeNull();
  });
});
