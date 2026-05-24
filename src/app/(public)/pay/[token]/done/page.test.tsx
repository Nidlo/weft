import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const usePaymentLinkByTokenSpy = vi.fn();

vi.mock("@/lib/hooks/use-orders", () => ({
  usePaymentLinkByToken: () => usePaymentLinkByTokenSpy(),
}));

import PayDonePage from "./page";

beforeEach(() => {
  usePaymentLinkByTokenSpy.mockReset();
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
});
