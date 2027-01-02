import { beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { GqlOrderDetail } from "@/types/graphql";
import { OfferForm } from "./offer-form";

const propose = vi.fn();

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/hooks/use-orders", () => ({
  useProposeOrderPrice: () => ({ proposeOrderPrice: propose, loading: false }),
}));

const ORDER = {
  id: "o1",
  deadline: "2027-02-05T12:00:00Z",
} as GqlOrderDetail;

function renderForm(onSent = vi.fn()) {
  render(
    <OfferForm
      order={ORDER}
      submitLabel="Send offer"
      cancelLabel="Cancel"
      onCancel={vi.fn()}
      onSent={onSent}
    />
  );
  return onSent;
}

beforeEach(() => {
  propose.mockReset();
});

describe("OfferForm", () => {
  it("sends the price in pesewas with the deadline as local midnight", async () => {
    propose.mockResolvedValue({});
    const user = userEvent.setup();
    const onSent = renderForm();

    await user.type(screen.getByLabelText("Your price (GHS)"), "650.50");
    fireEvent.change(screen.getByLabelText("New deadline"), {
      target: { value: "2027-03-01" },
    });
    await user.type(screen.getByLabelText("Message"), "Beading");
    await user.click(screen.getByRole("button", { name: "Send offer" }));

    await waitFor(() => expect(onSent).toHaveBeenCalled());
    expect(propose).toHaveBeenCalledWith({
      orderId: "o1",
      amount: 65050,
      deadline: new Date("2027-03-01T00:00:00").toISOString(),
      message: "Beading",
    });
  });

  it("keeps the order's deadline when none is picked", async () => {
    propose.mockResolvedValue({});
    const user = userEvent.setup();
    renderForm();

    expect(
      screen.getByText("Leave empty to keep 5 Feb 2027.")
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Your price (GHS)"), "400");
    await user.click(screen.getByRole("button", { name: "Send offer" }));

    expect(propose.mock.calls[0][0].deadline).toBeUndefined();
  });

  it("needs a price above zero", async () => {
    const user = userEvent.setup();
    renderForm();

    const send = screen.getByRole("button", { name: "Send offer" });
    expect(send).toBeDisabled();
    await user.type(screen.getByLabelText("Your price (GHS)"), "0");
    expect(send).toBeDisabled();
  });

  it("shows why an offer was refused and keeps what was typed", async () => {
    propose.mockRejectedValue(
      new Error("The deadline must be today or later.")
    );
    const user = userEvent.setup();
    const onSent = renderForm();

    await user.type(screen.getByLabelText("Your price (GHS)"), "400");
    await user.click(screen.getByRole("button", { name: "Send offer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The deadline must be today or later."
    );
    expect(screen.getByLabelText("Your price (GHS)")).toHaveValue(400);
    expect(onSent).not.toHaveBeenCalled();
  });
});
