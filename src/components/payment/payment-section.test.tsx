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
