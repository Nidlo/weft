import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// SharePaymentLinkButton talks to Apollo via hooks; mock both so the
// display tests don't have to spin up a MockedProvider. The button
// itself is exercised by its own test file.
vi.mock("@/lib/hooks/use-orders", () => ({
  useCreatePaymentLink: () => ({
    createPaymentLink: vi.fn(),
    loading: false,
    error: undefined,
  }),
}));

vi.mock("@/lib/hooks/use-earnings", () => ({
  usePayoutAccounts: () => ({
    accounts: [
      {
        id: "w1",
        userId: "u1",
        isPrimary: true,
        accountNumber: "0241111111",
        accountName: "Test",
        network: "mtn",
        networkLabel: "MTN",
        type: "momo",
        bankCode: null,
        isVerified: true,
        verifiedAt: null,
        createdAt: "2026-05-22",
      },
    ],
    loading: false,
    error: undefined,
    refetch: vi.fn(),
  }),
}));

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
    expect(screen.getAllByText(/GHS 1,500/).length).toBeGreaterThanOrEqual(1);
  });

  it("does NOT render per-row share buttons by default (client view)", () => {
    render(
      <PaymentScheduleDisplay items={[item()]} confirmedPrice={100_000} />
    );
    expect(
      screen.queryByRole("button", { name: /share payment link/i })
    ).toBeNull();
  });

  it("renders a per-row Share-link button when canShareLinks + orderId are set (designer view)", () => {
    render(
      <PaymentScheduleDisplay
        items={[
          item({ id: "row-a" }),
          item({
            id: "row-b",
            stage: "at_delivered",
            stageLabel: "On delivery",
            position: 1,
          }),
        ]}
        confirmedPrice={100_000}
        orderId="order-42"
        canShareLinks={true}
      />
    );
    const shareButtons = screen.getAllByRole("button", {
      name: /share payment link/i,
    });
    expect(shareButtons).toHaveLength(2);
  });

  it("hides per-row share buttons when canShareLinks is true but no orderId is provided (safety)", () => {
    render(
      <PaymentScheduleDisplay
        items={[item()]}
        confirmedPrice={100_000}
        canShareLinks={true}
      />
    );
    expect(
      screen.queryByRole("button", { name: /share payment link/i })
    ).toBeNull();
  });
});
