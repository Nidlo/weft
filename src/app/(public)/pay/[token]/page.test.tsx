import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const usePaymentLinkByTokenSpy = vi.fn();
const useAuthGuardSpy = vi.fn();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => useAuthGuardSpy(),
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  usePaymentLinkByToken: () => usePaymentLinkByTokenSpy(),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

import PayByTokenPage from "./page";

beforeEach(() => {
  usePaymentLinkByTokenSpy.mockReset();
  useAuthGuardSpy.mockReset();
  useAuthGuardSpy.mockReturnValue({
    user: { id: "u1", isOnboarded: true },
    isReady: true,
  });
});

// React 19's `use()` reads the promise's internal status/value to decide
// whether to suspend. A bare Promise.resolve() doesn't expose those, so
// the page would suspend forever in tests. Mark the promise fulfilled
// up-front so `use(params)` returns synchronously - same pattern as the
// order-detail page test.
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

describe("PayByTokenPage", () => {
  it("renders a friendly state when the link is missing (returns null)", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({ link: null, loading: false });
    render(<PayByTokenPage params={paramsPromise("missing")} />);
    expect(
      await screen.findByText(/this payment link is no longer valid/i)
    ).toBeInTheDocument();
  });

  it("renders the revoked state when status === 'revoked'", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        id: "l1",
        orderId: "o1",
        scheduleItemId: null,
        label: "Deposit",
        amountPesewas: 50_000,
        token: "tok",
        status: "revoked",
        statusLabel: "Revoked",
        usedAt: null,
        createdAt: "2026-05-22",
        paymentId: null,
      },
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("tok")} />);
    expect(
      await screen.findByText(/designer revoked this link/i)
    ).toBeInTheDocument();
  });

  it("renders the paid state when status === 'used'", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        id: "l1",
        orderId: "o1",
        scheduleItemId: null,
        label: "Full balance",
        amountPesewas: 100_000,
        token: "tok",
        status: "used",
        statusLabel: "Paid",
        usedAt: "2026-05-22",
        createdAt: "2026-05-22",
        paymentId: "p1",
      },
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("tok")} />);
    expect(await screen.findByText(/already been paid/i)).toBeInTheDocument();
  });

  it("renders the amount + Pay-now CTA for an active link", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        id: "l1",
        orderId: "order-42",
        scheduleItemId: null,
        label: "Final balance",
        amountPesewas: 125_000,
        token: "abc",
        status: "active",
        statusLabel: "Active",
        usedAt: null,
        createdAt: "2026-05-22",
        paymentId: null,
      },
      loading: false,
    });
    render(<PayByTokenPage params={paramsPromise("abc")} />);
    expect(await screen.findByText(/^Final balance$/i)).toBeInTheDocument();
    expect(screen.getByText(/GHS 1,250/)).toBeInTheDocument();
    const cta = screen.getByRole("link", { name: /pay now/i });
    expect(cta).toHaveAttribute("href", "/orders/order-42/pay");
  });
});
