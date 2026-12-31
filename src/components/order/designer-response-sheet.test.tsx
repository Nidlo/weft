import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { GqlOrderDetail } from "@/types/graphql";
import { DesignerResponseSheet } from "./designer-response-sheet";

const respond = vi.fn();
const propose = vi.fn();

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/hooks/use-orders", () => ({
  useRespondToOrder: () => ({ respondToOrder: respond, loading: false }),
  useProposeOrderPrice: () => ({ proposeOrderPrice: propose, loading: false }),
}));

const ORDER = {
  id: "o1",
  budgetMin: 20000,
  budgetMax: 50000,
  deadline: "2027-02-05T12:00:00Z",
} as GqlOrderDetail;

beforeEach(() => {
  respond.mockReset();
  propose.mockReset();
});

async function open(action: string) {
  const user = userEvent.setup();
  const onSuccess = vi.fn();
  render(<DesignerResponseSheet order={ORDER} onSuccess={onSuccess} />);
  await user.click(screen.getByRole("button", { name: "Respond to Order" }));
  await user.click(await screen.findByRole("button", { name: action }));
  return { user, onSuccess };
}

describe("DesignerResponseSheet", () => {
  it("sends a counter offer", async () => {
    propose.mockResolvedValue({});
    const { user, onSuccess } = await open("Counter Offer");

    await user.type(screen.getByLabelText("Your price (GHS)"), "600");
    await user.click(
      screen.getByRole("button", { name: "Send Counter Offer" })
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(propose).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: "o1", amount: 60000 })
    );
    expect(respond).not.toHaveBeenCalled();
  });

  it("shows why a price above the budget can't be accepted, and clears it on Back", async () => {
    const message =
      "That's above the client's budget. Send a counter-offer so they can agree to it.";
    respond.mockRejectedValue(new Error(message));
    const { user, onSuccess } = await open("Accept at a price");

    await user.clear(screen.getByLabelText("Confirm price (GHS)"));
    await user.type(screen.getByLabelText("Confirm price (GHS)"), "600");
    await user.click(screen.getByRole("button", { name: "Confirm Accept" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(onSuccess).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
