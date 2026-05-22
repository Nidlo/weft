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

// MomoPendingScreen polls a query; mock it out to a sentinel so we
// don't have to spin up Apollo just to render the post-OTP step.
vi.mock("@/components/payment/momo-pending-screen", () => ({
  MomoPendingScreen: ({ reference }: { reference: string }) => (
    <div data-testid="momo-pending">{reference}</div>
  ),
}));

vi.mock("@/components/payment/otp-verification", () => ({
  OtpVerification: ({ onSubmit }: { onSubmit: (otp: string) => void }) => (
    <button type="button" onClick={() => onSubmit("123456")}>
      submit-otp
    </button>
  ),
}));

vi.mock("@/components/payment/payment-method-selector", () => ({
  PaymentMethodSelector: ({
    onSelect,
  }: {
    onSelect: (method: string, phone?: string) => void;
  }) => (
    <button
      type="button"
      onClick={() => onSelect("momo_mtn", "0241111111")}
      data-testid="pick-mtn"
    >
      pick-mtn
    </button>
  ),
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

describe("PayByTokenPage (Slice 3b anonymous pay)", () => {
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

  it("hides the in-app sign-in hint on the anonymous flow (Slice 3b: no sign-in needed)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByText(/^Deposit$/);
    expect(screen.queryByTestId("anon-signin-hint")).toBeNull();
    expect(screen.getByTestId("anon-no-signin-hint")).toBeInTheDocument();
  });

  it("calls initiatePaymentByLink with the selected method + phone", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
      refetch: vi.fn(),
    });
    initiatePaymentByLinkSpy.mockResolvedValue({
      payment: { reference: "ref-1" },
      requiresOtp: false,
      sessionId: null,
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    await screen.findByTestId("pick-mtn");
    fireEvent.click(screen.getByTestId("pick-mtn"));

    await waitFor(() => {
      expect(initiatePaymentByLinkSpy).toHaveBeenCalledTimes(1);
    });
    expect(initiatePaymentByLinkSpy.mock.calls[0][0]).toMatchObject({
      token: "abc",
      method: "momo_mtn",
      phone: "0241111111",
    });
    expect(await screen.findByTestId("momo-pending")).toBeInTheDocument();
  });

  it("routes to the OTP step when the server says requiresOtp + sessionId", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
      refetch: vi.fn(),
    });
    initiatePaymentByLinkSpy.mockResolvedValueOnce({
      payment: { reference: "ref-otp" },
      requiresOtp: true,
      sessionId: "sess-1",
      isMomo: true,
    });
    initiatePaymentByLinkSpy.mockResolvedValueOnce({
      payment: { reference: "ref-otp" },
      requiresOtp: false,
      sessionId: null,
      isMomo: true,
    });

    render(<PayByTokenPage params={paramsPromise("abc")} />);
    fireEvent.click(await screen.findByTestId("pick-mtn"));

    // Mocked OtpVerification renders a "submit-otp" button.
    const otpButton = await screen.findByText(/submit-otp/i);
    fireEvent.click(otpButton);

    await waitFor(() => {
      expect(initiatePaymentByLinkSpy).toHaveBeenCalledTimes(2);
    });
    expect(initiatePaymentByLinkSpy.mock.calls[1][0]).toMatchObject({
      token: "abc",
      otp: "123456",
      sessionId: "sess-1",
    });
    expect(await screen.findByTestId("momo-pending")).toBeInTheDocument();
  });

  it("surfaces a friendly error if the mutation rejects (e.g. throttle)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: activeLink,
      loading: false,
      refetch: vi.fn(),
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
    fireEvent.click(await screen.findByTestId("pick-mtn"));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/rate limit/i);
    });
  });
});
