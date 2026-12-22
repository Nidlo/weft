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

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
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

// Test against the client component directly; the sibling page.tsx is
// a thin Server Component that just emits generateMetadata and renders
// this same client. Importing page.tsx would pull in the `server-only`
// package, which vitest can't resolve.
import { PayByTokenClient as PayByTokenPage } from "./pay-by-token-client";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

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
  surchargeAmountPesewas: 1_000,
  totalChargedPesewas: 51_000,
  designerDisplayName: "Adwoa Studio",
  token: "abc",
  status: "active" as const,
  statusLabel: "Active",
  usedAt: null,
  createdAt: "2026-05-22",
  paymentId: null,
};

/**
 * Drive the PaymentMethodSelector: pick MTN (1st card), type the phone,
 * click "Continue to Pay". Mirrors the in-app payment flow exactly.
 */
async function proceedWithMtn(phone = "0241111111"): Promise<void> {
  const cards = await screen.findAllByText(/Mobile Money|MTN MoMo/i);
  // First clickable card row is MTN
  fireEvent.click(cards[0]);
  const phoneInput = await screen.findByLabelText(/mobile money number/i);
  fireEvent.change(phoneInput, { target: { value: phone } });
  fireEvent.click(screen.getByRole("button", { name: /continue to pay/i }));
}

describe("PayByTokenPage (Slice 6 hosted-link redirect)", () => {
  it("renders missing / revoked / used states (link guards)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({ link: null, loading: false });
    const { unmount } = render(<PayByTokenPage params={paramsPromise("m1")} />);
    expect(
      await screen.findByText(/this payment link is no longer valid/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Invalid")).toHaveAttribute(
      "data-variant",
      "warning"
    );
    expect(
      screen.getByRole("heading", { level: 1, name: /no longer valid/i })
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
    expect(screen.getByText("Revoked")).toHaveAttribute(
      "data-variant",
      "neutral"
    );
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
    expect(screen.getByText("Paid")).toHaveAttribute("data-variant", "success");
  });

  it("shows the static 'Pay your designer' heading while the link is loading", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({ link: null, loading: true });
    render(<PayByTokenPage params={paramsPromise("loading")} />);
    // Real text (not just skeleton bars) so there's an LCP candidate on
    // screen before the link query resolves.
    expect(await screen.findByText(/pay your designer/i)).toBeInTheDocument();
  });

  it("renders the headline total + method selector for an active link", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    expect(await screen.findByText(/^Deposit$/)).toBeInTheDocument();
    // Single headline = totalChargedPesewas (510), NOT amountPesewas (500).
    expect(screen.getByTestId("pay-total")).toHaveTextContent(/GHS 510/);
    expect(screen.getByTestId("pay-method-selector")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue to pay/i })
    ).toBeDisabled();
  });

  it("never renders the service-fee breakdown on the shared page", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Deposit$/);
    expect(screen.queryByTestId("pay-breakdown")).toBeNull();
    expect(screen.queryByText(/service fee/i)).toBeNull();
  });

  it("still shows the headline total when no surcharge is configured", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...activeLink,
        surchargeAmountPesewas: 0,
        totalChargedPesewas: activeLink.amountPesewas,
      },
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Deposit$/);
    expect(screen.getByTestId("pay-total")).toHaveTextContent(/GHS 500/);
  });

  it("calls initiatePaymentByLink with the picked method + phone + redirectUrl", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    initiatePaymentByLinkSpy.mockResolvedValue({
      payment: { reference: "ref-1" },
      authorizationUrl: "https://checkout.example/abc123",
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Deposit$/);
    await proceedWithMtn("0245555555");

    await waitFor(() => {
      expect(initiatePaymentByLinkSpy).toHaveBeenCalledTimes(1);
    });
    const call = initiatePaymentByLinkSpy.mock.calls[0][0];
    expect(call.token).toBe("abc");
    expect(call.method).toBe("momo_mtn");
    expect(call.phone).toBe("0245555555");
    expect(call.callbackUrl).toBeUndefined();
    expect(call.redirectUrl).toContain("/pay/abc/done");
  });

  it("redirects to the authorizationUrl returned by the BE", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    initiatePaymentByLinkSpy.mockResolvedValue({
      payment: { reference: "ref-1" },
      authorizationUrl: "https://checkout.example/test-redirect-target",
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Deposit$/);
    await proceedWithMtn();

    await waitFor(() => {
      expect(window.location.href).toBe(
        "https://checkout.example/test-redirect-target"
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
    await screen.findByText(/^Deposit$/);
    await proceedWithMtn();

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
    initiatePaymentByLinkSpy.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [
          {
            message:
              "Rate limit for Mutation.initiatePaymentByLink exceeded. Try again later.",
          },
        ],
      })
    );

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Deposit$/);
    await proceedWithMtn();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/rate limit/i);
    });
  });

  it("renders the method selector regardless of auth state (Header handles sign-in CTAs)", async () => {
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
    expect(screen.getByTestId("pay-method-selector")).toBeInTheDocument();
  });
});
