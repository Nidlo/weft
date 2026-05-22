import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const setPaymentScheduleSpy = vi.fn();
const useSetPaymentScheduleSpy = vi.fn(() => ({
  setPaymentSchedule: setPaymentScheduleSpy,
  loading: false,
  error: undefined,
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useSetPaymentSchedule: () => useSetPaymentScheduleSpy(),
}));

import { PaymentScheduleEditor } from "./payment-schedule-editor";
import type { GqlOrderDetail } from "@/types/graphql";

function makeOrder(overrides: Partial<GqlOrderDetail> = {}): GqlOrderDetail {
  const base: Partial<GqlOrderDetail> = {
    id: "order-1",
    clientId: "client-1",
    designerId: "designer-1",
    measurementId: null,
    blueprint: {} as GqlOrderDetail["blueprint"],
    status: "pending",
    budgetMin: 50_000,
    budgetMax: 200_000,
    counterPrice: null,
    counterMessage: null,
    declineReason: null,
    confirmedPrice: 100_000,
    deadline: "2026-07-01T00:00:00Z",
    deadlineStart: null,
    isRush: false,
    isInternal: false,
    notes: null,
    clientPhone: null,
    clientName: null,
    clientDisplayName: null,
    hasLinkedClient: true,
    deliveredAt: null,
    cancelledAt: null,
    cancelReason: null,
    createdAt: "2026-05-22T00:00:00Z",
    paymentSchedule: [],
    payments: [],
    payouts: [],
    externalPayments: [],
    paymentSummary: null,
    updates: [],
    items: [],
    materials: [],
    garmentEases: [],
    review: null,
    conversation: null,
    client: null,
    designer: {} as GqlOrderDetail["designer"],
    measurement: null,
  };
  return { ...base, ...overrides } as GqlOrderDetail;
}

beforeEach(() => {
  setPaymentScheduleSpy.mockReset();
  useSetPaymentScheduleSpy.mockClear();
});

describe("<PaymentScheduleEditor />", () => {
  it("renders the default 50/50 draft when the order has no schedule", () => {
    render(<PaymentScheduleEditor order={makeOrder()} />);
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    expect(screen.getByText(/adds up exactly/i)).toBeInTheDocument();
  });

  it("flags 'short' when total < confirmed price", () => {
    render(<PaymentScheduleEditor order={makeOrder()} />);
    // Lower the first row from 50 to 30 -> total = 80% -> short by 20% = GHS 200
    const percentInputs = screen.getAllByLabelText(/percentage of order/i);
    fireEvent.change(percentInputs[0], { target: { value: "30" } });
    expect(screen.getByText(/GHS 200(\.00)? short/i)).toBeInTheDocument();
  });

  it("flags 'over' when total > confirmed price", () => {
    render(<PaymentScheduleEditor order={makeOrder()} />);
    const percentInputs = screen.getAllByLabelText(/percentage of order/i);
    fireEvent.change(percentInputs[0], { target: { value: "80" } });
    expect(screen.getByText(/GHS 300(\.00)? over/i)).toBeInTheDocument();
  });

  it("applies the 'pay in full upfront' preset", () => {
    render(<PaymentScheduleEditor order={makeOrder()} />);
    fireEvent.click(
      screen.getByRole("button", { name: /pay in full upfront/i })
    );
    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    expect(screen.getByText(/adds up exactly/i)).toBeInTheDocument();
  });

  it("disables Save when the total doesn't match the price", () => {
    render(<PaymentScheduleEditor order={makeOrder()} />);
    const percentInputs = screen.getAllByLabelText(/percentage of order/i);
    fireEvent.change(percentInputs[0], { target: { value: "10" } });
    const saveButton = screen.getByRole("button", { name: /save schedule/i });
    expect(saveButton).toBeDisabled();
  });

  it("submits the resolved items via the hook when totals match", async () => {
    setPaymentScheduleSpy.mockResolvedValue({ id: "order-1" });
    render(<PaymentScheduleEditor order={makeOrder()} />);
    fireEvent.click(screen.getByRole("button", { name: /save schedule/i }));

    expect(setPaymentScheduleSpy).toHaveBeenCalledTimes(1);
    const call = setPaymentScheduleSpy.mock.calls[0][0];
    expect(call.orderId).toBe("order-1");
    expect(call.items).toEqual([
      { stage: "at_confirmation", percentX100: 5000 },
      { stage: "at_delivered", percentX100: 5000 },
    ]);
  });

  it("submits an empty items list when 'Clear schedule' is pressed", async () => {
    setPaymentScheduleSpy.mockResolvedValue({ id: "order-1" });
    render(
      <PaymentScheduleEditor
        order={makeOrder({
          paymentSchedule: [
            {
              id: "i1",
              orderId: "order-1",
              stage: "at_confirmation",
              stageLabel: "On confirmation",
              percentX100: 5000,
              amountPesewas: null,
              position: 0,
            },
            {
              id: "i2",
              orderId: "order-1",
              stage: "at_delivered",
              stageLabel: "On delivery",
              percentX100: 5000,
              amountPesewas: null,
              position: 1,
            },
          ],
        })}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /clear schedule/i }));

    expect(setPaymentScheduleSpy).toHaveBeenCalledWith({
      orderId: "order-1",
      items: [],
    });
  });

  it("shows a friendly hint when the order has no confirmed price yet", () => {
    render(
      <PaymentScheduleEditor order={makeOrder({ confirmedPrice: null })} />
    );
    expect(
      screen.getByText(/set a confirmed price on the order first/i)
    ).toBeInTheDocument();
  });
});
