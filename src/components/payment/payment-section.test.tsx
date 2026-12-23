import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { PaymentSection } from "./payment-section";
import type { GqlPayment, GqlPaymentSummary } from "@/types/graphql";

const emptyPayments: GqlPayment[] = [];

function summary(
  overrides: Partial<GqlPaymentSummary> = {}
): GqlPaymentSummary {
  return {
    depositAmount: 50_000,
    balanceAmount: 50_000,
    depositOwed: 50_000,
    balanceOwed: 50_000,
    depositStatus: null,
    balanceStatus: null,
    totalPaid: 0,
    totalPaidGateway: 0,
    totalPaidExternal: 0,
    amountRemaining: 100_000,
    isFullyPaid: false,
    // Default to legacy shape (no schedule) so existing tests exercise
    // the Deposit/Balance fallback. Slice-5 tests override this with
    // a non-empty installments array.
    installments: [],
    ...overrides,
  } as GqlPaymentSummary;
}

describe("PaymentSection - in-app Pay buttons (Slice 3c live)", () => {
  it("renders the Pay Deposit button as a link to the pay route when deposit is owed", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary()}
        isClient={true}
        orderStatus="confirmed"
      />
    );

    const link = screen.getByRole("link", { name: /pay deposit/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/orders/ord-1/pay?type=deposit");
    // No "Soon" badge anymore.
    expect(link).not.toHaveTextContent(/soon/i);
  });

  it("shows the Pay Balance link only after deposit is settled", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary({
          depositOwed: 0,
          balanceOwed: 50_000,
          depositStatus: "success",
        })}
        isClient={true}
        orderStatus="confirmed"
      />
    );

    const link = screen.getByRole("link", { name: /pay balance/i });
    expect(link).toHaveAttribute("href", "/orders/ord-1/pay?type=balance");
    expect(
      screen.queryByRole("link", { name: /pay deposit/i })
    ).not.toBeInTheDocument();
  });

  it("hides Pay buttons for the designer (only the client should pay)", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary()}
        isClient={false}
        orderStatus="confirmed"
      />
    );

    expect(
      screen.queryByRole("link", { name: /pay deposit/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /pay balance/i })
    ).not.toBeInTheDocument();
  });

  it("hides the section entirely on cancelled / declined / pending orders", () => {
    const { container, rerender } = render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary()}
        isClient={true}
        orderStatus="cancelled"
      />
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary()}
        isClient={true}
        orderStatus="pending"
      />
    );
    expect(container.firstChild).toBeNull();
  });
});

describe("PaymentSection - per-installment progress (Slice 5)", () => {
  it("falls back to the Deposit/Balance grid for legacy orders with no installments", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary()} // installments: [] by default
        isClient={true}
        orderStatus="confirmed"
      />
    );

    expect(screen.getByTestId("payment-legacy-tiles")).toBeInTheDocument();
    expect(screen.queryByTestId("payment-installment-list")).toBeNull();
    expect(screen.getByText(/^Deposit$/)).toBeInTheDocument();
    expect(screen.getByText(/^Balance$/)).toBeInTheDocument();
  });

  it("renders one row per installment with stage label + amount + status", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary({
          totalPaid: 60_000,
          totalPaidExternal: 60_000,
          amountRemaining: 40_000,
          depositOwed: 0,
          balanceOwed: 40_000,
          depositStatus: "success",
          installments: [
            {
              scheduleItemId: "i1",
              stage: "at_confirmation",
              stageLabel: "On confirmation",
              amountPesewas: 60_000,
              paidPesewas: 60_000,
              owedPesewas: 0,
              status: "paid",
            },
            {
              scheduleItemId: "i2",
              stage: "at_fabric_ready",
              stageLabel: "Once fabric is ready",
              amountPesewas: 20_000,
              paidPesewas: 0,
              owedPesewas: 20000,
              status: "unpaid",
            },
            {
              scheduleItemId: "i3",
              stage: "at_delivered",
              stageLabel: "On delivery",
              amountPesewas: 20_000,
              paidPesewas: 0,
              owedPesewas: 20000,
              status: "unpaid",
            },
          ],
        })}
        isClient={true}
        orderStatus="confirmed"
      />
    );

    expect(screen.queryByTestId("payment-legacy-tiles")).toBeNull();
    expect(screen.getByTestId("payment-installment-list")).toBeInTheDocument();
    expect(screen.getByTestId("installment-i1")).toHaveTextContent(
      /On confirmation/i
    );
    // i1 row contains both the "Paid GHS 600.00" subtitle and the
    // "Paid" status badge - either match is fine for this check.
    expect(screen.getByTestId("installment-i1")).toHaveTextContent(/Paid/i);
    expect(screen.getByTestId("installment-i2")).toHaveTextContent(/Unpaid/i);
    expect(screen.getByTestId("installment-i3")).toHaveTextContent(
      /On delivery/i
    );
  });

  it("renders a 'partial' status with paid / remaining copy when paid < amount", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary({
          totalPaid: 30_000,
          amountRemaining: 70_000,
          depositOwed: 20_000,
          installments: [
            {
              scheduleItemId: "row-a",
              stage: "at_confirmation",
              stageLabel: "On confirmation",
              amountPesewas: 50_000,
              paidPesewas: 30_000,
              owedPesewas: 20000,
              status: "partial",
            },
            {
              scheduleItemId: "row-b",
              stage: "at_delivered",
              stageLabel: "On delivery",
              amountPesewas: 50_000,
              paidPesewas: 0,
              owedPesewas: 50000,
              status: "unpaid",
            },
          ],
        })}
        isClient={true}
        orderStatus="confirmed"
      />
    );

    const partialRow = screen.getByTestId("installment-row-a");
    expect(partialRow).toHaveTextContent(/Partial/i);
    expect(partialRow).toHaveTextContent(/Paid GHS 300\.00/i);
    expect(partialRow).toHaveTextContent(/GHS 200\.00 to go/i);
  });

  it("still shows the Pay Deposit button when the deposit installment is unpaid", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={summary({
          depositOwed: 60_000,
          balanceOwed: 40_000,
          installments: [
            {
              scheduleItemId: "row-a",
              stage: "at_confirmation",
              stageLabel: "On confirmation",
              amountPesewas: 60_000,
              paidPesewas: 0,
              owedPesewas: 60000,
              status: "unpaid",
            },
            {
              scheduleItemId: "row-b",
              stage: "at_delivered",
              stageLabel: "On delivery",
              amountPesewas: 40_000,
              paidPesewas: 0,
              owedPesewas: 40000,
              status: "unpaid",
            },
          ],
        })}
        isClient={true}
        orderStatus="confirmed"
      />
    );

    expect(screen.getByRole("link", { name: /pay deposit/i })).toHaveAttribute(
      "href",
      "/orders/ord-1/pay?type=deposit"
    );
  });
});

describe("PaymentSection - without a payment summary", () => {
  it("says the details are unavailable and offers no Pay button", () => {
    render(
      <PaymentSection
        orderId="ord-1"
        confirmedPrice={100_000}
        payments={emptyPayments}
        summary={null}
        isClient={true}
        orderStatus="confirmed"
      />
    );

    expect(
      screen.getByTestId("payment-summary-unavailable")
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /pay/i })).toBeNull();
    // No amount is invented from the price.
    expect(screen.queryByText(/500\.00/)).toBeNull();
  });
});
