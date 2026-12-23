import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const usePaymentLinkByTokenSpy = vi.fn();
const verifyPaymentLinkPaymentSpy = vi.fn();

vi.mock("@/lib/hooks/use-orders", () => ({
  usePaymentLinkByToken: () => usePaymentLinkByTokenSpy(),
}));

vi.mock("@/lib/hooks/use-payments", () => ({
  useVerifyPaymentLinkPayment: () => ({
    verifyPaymentLinkPayment: verifyPaymentLinkPaymentSpy,
    loading: false,
    error: undefined,
  }),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import { useAuthStore } from "@/lib/stores/auth";
import type { User } from "@/lib/stores/auth";
import PayDonePage from "./page";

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

beforeEach(() => {
  usePaymentLinkByTokenSpy.mockReset();
  verifyPaymentLinkPaymentSpy.mockReset();
  verifyPaymentLinkPaymentSpy.mockResolvedValue(null);
  setAuthState({ isAuthenticated: false, hasHydrated: true });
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

const baseLink = {
  id: "l1",
  orderId: "order-42",
  scheduleItemId: null,
  label: "Deposit",
  amountPesewas: 50_000,
  surchargeAmountPesewas: 1_000,
  totalChargedPesewas: 51_000,
  token: "abc",
  statusLabel: "Active",
  usedAt: null,
  createdAt: "2026-05-22",
  paymentId: null,
};

describe("PayDonePage (Slice 6 hosted-link redirect target)", () => {
  it("renders the success card when the link is used", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...baseLink,
        status: "used" as const,
        statusLabel: "Paid",
        usedAt: "2026-05-23",
        paymentId: "p1",
      },
      loading: false,
      refetch: vi.fn(),
    });
    render(<PayDonePage params={paramsPromise("abc")} />);
    expect(await screen.findByTestId("done-success")).toBeInTheDocument();
    expect(screen.getByText(/payment received/i)).toBeInTheDocument();
    expect(screen.getByText(/GHS 500/)).toBeInTheDocument();
    expect(screen.getByText("Paid")).toHaveAttribute("data-variant", "success");
    expect(
      screen.getByRole("heading", { level: 1, name: /payment received/i })
    ).toBeInTheDocument();
  });

  it("renders the awaiting-confirmation card when the link is still active", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: { ...baseLink, status: "active" as const },
      loading: false,
      refetch: vi.fn(),
    });
    render(<PayDonePage params={paramsPromise("abc")} />);
    expect(await screen.findByTestId("done-awaiting")).toBeInTheDocument();
    expect(screen.getByText(/awaiting confirmation/i)).toBeInTheDocument();
    expect(screen.getByText("Pending")).toHaveAttribute(
      "data-variant",
      "warning"
    );
  });

  it("renders a revoked notice when the designer revoked the link", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...baseLink,
        status: "revoked" as const,
        statusLabel: "Revoked",
      },
      loading: false,
      refetch: vi.fn(),
    });
    render(<PayDonePage params={paramsPromise("abc")} />);
    expect(await screen.findByText(/link was revoked/i)).toBeInTheDocument();
  });

  it("renders a closing-up state when the link query is still loading", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: null,
      loading: true,
      refetch: vi.fn(),
    });
    render(<PayDonePage params={paramsPromise("abc")} />);
    expect(await screen.findByText(/closing up/i)).toBeInTheDocument();
  });

  it("shows the closing-up card, not bare bars, while the route params resolve", async () => {
    render(<PayDonePage params={new Promise(() => {})} />);
    expect(await screen.findByText(/closing up/i)).toBeInTheDocument();
    expect(screen.getByText("Checking")).toHaveAttribute(
      "data-variant",
      "info"
    );
    expect(usePaymentLinkByTokenSpy).not.toHaveBeenCalled();
  });

  it("success CTA routes authenticated viewers straight to the order", async () => {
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
      link: {
        ...baseLink,
        status: "used" as const,
        statusLabel: "Paid",
        usedAt: "2026-05-23",
        paymentId: "p1",
      },
      loading: false,
      refetch: vi.fn(),
    });
    render(<PayDonePage params={paramsPromise("abc")} />);
    const cta = await screen.findByTestId("done-cta");
    expect(cta).toHaveTextContent(/view your order/i);
    expect(cta.getAttribute("href")).toBe("/orders/order-42");
  });

  it("success CTA sends anonymous viewers to phone-auth with the order as the next target", async () => {
    setAuthState({ isAuthenticated: false, user: null, hasHydrated: true });
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: {
        ...baseLink,
        status: "used" as const,
        statusLabel: "Paid",
        usedAt: "2026-05-23",
        paymentId: "p1",
      },
      loading: false,
      refetch: vi.fn(),
    });
    render(<PayDonePage params={paramsPromise("abc")} />);
    const cta = await screen.findByTestId("done-cta");
    expect(cta).toHaveTextContent(/sign in to track your order/i);
    expect(cta.getAttribute("href")).toBe("/auth?next=%2Forders%2Forder-42");
  });
});

describe("PayDonePage - invalid link", () => {
  it("says the link is not valid instead of spinning forever", async () => {
    usePaymentLinkByTokenSpy.mockReturnValue({
      link: null,
      loading: false,
      refetch: vi.fn(),
    });

    render(<PayDonePage params={paramsPromise("nope")} />);

    expect(await screen.findByTestId("pay-link-invalid")).toBeInTheDocument();
  });
});
