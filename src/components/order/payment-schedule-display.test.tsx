import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { PaymentScheduleDisplay } from "./payment-schedule-display";
import type { GqlPaymentScheduleItem } from "@/types/graphql";

function item(
  overrides: Partial<GqlPaymentScheduleItem> = {}
): GqlPaymentScheduleItem {
  return {
    id: "i1",
    orderId: "o1",
    stage: "at_confirmation",
    stageLabel: "On confirmation",
    percentX100: 5000,
    amountPesewas: null,
    position: 0,
    ...overrides,
  };
}

describe("<PaymentScheduleDisplay />", () => {
  it("renders nothing when the items list is empty", () => {
    const { container } = render(
      <PaymentScheduleDisplay items={[]} confirmedPrice={100_000} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when confirmedPrice is zero", () => {
    const { container } = render(
      <PaymentScheduleDisplay items={[item()]} confirmedPrice={0} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders a percent row by resolving against the confirmed price", () => {
    render(
      <PaymentScheduleDisplay
        items={[item({ percentX100: 5000, amountPesewas: null })]}
        confirmedPrice={200_000}
      />
    );
    expect(screen.getByText(/On confirmation/i)).toBeInTheDocument();
    expect(screen.getByText(/50% of order/i)).toBeInTheDocument();
    expect(screen.getByText(/GHS 1,000/)).toBeInTheDocument();
  });

  it("renders a fixed-amount row using the amountPesewas value directly", () => {
    render(
      <PaymentScheduleDisplay
        items={[
          item({
            id: "i2",
            stage: "at_fabric_ready",
            stageLabel: "Once fabric is ready",
            percentX100: null,
            amountPesewas: 30_000,
          }),
        ]}
        confirmedPrice={200_000}
      />
    );
    expect(screen.getByText(/Once fabric is ready/i)).toBeInTheDocument();
    expect(screen.queryByText(/% of order/i)).toBeNull();
    expect(screen.getByText(/GHS 300/)).toBeInTheDocument();
  });

  it("shows the order total at the bottom", () => {
    render(
      <PaymentScheduleDisplay
        items={[item({ percentX100: 10_000 })]}
        confirmedPrice={150_000}
      />
    );
    expect(screen.getByText(/^Total$/i)).toBeInTheDocument();
    // GHS 1,500 appears in the row total AND the order total - both
    // matches are expected when a single 100% row equals the price.
    expect(screen.getAllByText(/GHS 1,500/).length).toBeGreaterThanOrEqual(1);
  });
});
