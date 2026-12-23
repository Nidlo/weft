import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { EarningsBreakdown } from "./earnings-breakdown";
import type { GqlEarningsBreakdownItem } from "@/types/graphql";

function row(
  overrides: Partial<GqlEarningsBreakdownItem> = {}
): GqlEarningsBreakdownItem {
  return {
    source: "app",
    payoutId: "po-1",
    orderId: "ord-abcdef12",
    grossPesewas: 50000,
    feePesewas: 5000,
    netPesewas: 45000,
    status: "success",
    transferredAt: "2026-05-10T10:00:00Z",
    createdAt: "2026-05-10T09:00:00Z",
    ...overrides,
  };
}

describe("EarningsBreakdown", () => {
  it("renders the empty state when no rows", () => {
    render(<EarningsBreakdown rows={[]} loading={false} />);
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: /no transactions in this period/i,
      })
    ).toBeInTheDocument();
  });

  it("renders one row per payout with the short order id", () => {
    render(
      <EarningsBreakdown
        rows={[
          row({ payoutId: "po-1", orderId: "abcdef1234567890" }),
          row({
            payoutId: "po-2",
            orderId: "zyxwvuts87654321",
            status: "wallet_pending",
          }),
        ]}
        loading={false}
      />
    );
    expect(screen.getByText(/Order · abcdef12/i)).toBeInTheDocument();
    expect(screen.getByText(/Order · zyxwvuts/i)).toBeInTheDocument();
  });

  it("labels rows according to status", () => {
    render(
      <EarningsBreakdown
        rows={[
          row({ payoutId: "po-a", status: "success" }),
          row({ payoutId: "po-b", status: "wallet_pending" }),
          row({ payoutId: "po-c", status: "failed" }),
          row({ payoutId: "po-d", status: "refunded" }),
        ]}
        loading={false}
      />
    );
    expect(screen.getByText(/reached your momo/i)).toBeInTheDocument();
    expect(screen.getByText(/awaiting payout setup/i)).toBeInTheDocument();
    // Failed payouts: the money is still in the designer's in-app
    // wallet, so the label tells them that instead of pointing at a
    // "Retry" button only admin can press.
    expect(
      screen.getByText(/held in your nidlo wallet, support is on it/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/refunded to client/i)).toBeInTheDocument();
  });

  it("renders each payout status as a design system tag with its tone", () => {
    render(
      <EarningsBreakdown
        rows={[
          row({ payoutId: "po-a", status: "success" }),
          row({ payoutId: "po-b", status: "wallet_pending" }),
          row({ payoutId: "po-c", status: "pending" }),
        ]}
        loading={false}
      />
    );
    expect(screen.getByText(/reached your momo/i)).toHaveAttribute(
      "data-variant",
      "success"
    );
    expect(screen.getByText(/awaiting payout setup/i)).toHaveAttribute(
      "data-variant",
      "warning"
    );
    expect(screen.getByText(/^pending$/i)).toHaveAttribute(
      "data-variant",
      "neutral"
    );
  });

  it("renders rows as links to the order detail page", () => {
    render(
      <EarningsBreakdown
        rows={[row({ orderId: "abcdef1234567890" })]}
        loading={false}
      />
    );
    const link = screen.getByRole("link", { name: /order abcdef12/i });
    expect(link).toHaveAttribute("href", "/orders/abcdef1234567890");
  });

  it("displays gross − fee breakdown alongside the net when a fee was charged", () => {
    render(
      <EarningsBreakdown
        rows={[
          row({
            grossPesewas: 100_000,
            feePesewas: 10_000,
            netPesewas: 90_000,
          }),
        ]}
        loading={false}
      />
    );
    expect(screen.getByText(/GHS 900\.00/i)).toBeInTheDocument();
    // formatPesewas doesn't add thousands separators - 100000 -> "GHS 1000.00".
    expect(
      screen.getByText(/gross GHS 1000\.00 − fee GHS 100\.00/i)
    ).toBeInTheDocument();
  });

  it("hides the gross − fee breakdown when fee is zero (designer keeps all)", () => {
    render(
      <EarningsBreakdown
        rows={[
          row({
            grossPesewas: 100_000,
            feePesewas: 0,
            netPesewas: 100_000,
          }),
        ]}
        loading={false}
      />
    );
    expect(screen.getByText(/GHS 1000\.00/i)).toBeInTheDocument();
    expect(screen.queryByText(/gross/i)).toBeNull();
    expect(screen.queryByText(/fee/i)).toBeNull();
  });

  it("renders an Offline pill on rows where source === 'offline'", () => {
    render(
      <EarningsBreakdown
        rows={[
          row({
            source: "offline",
            payoutId: "ep-1",
            orderId: "ordoffline1234",
          }),
        ]}
        loading={false}
      />
    );
    expect(screen.getByTestId("offline-pill")).toBeInTheDocument();
    expect(screen.getByTestId("offline-pill")).toHaveTextContent(/offline/i);
  });

  it("does not render the Offline pill on app rows", () => {
    render(
      <EarningsBreakdown
        rows={[row({ source: "app", payoutId: "po-app-1" })]}
        loading={false}
      />
    );
    expect(screen.queryByTestId("offline-pill")).toBeNull();
  });
});
