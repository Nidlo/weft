import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { GqlOrderDetail, GqlOrderOffer } from "@/types/graphql";
import { OrderOffers } from "./order-offers";

const acceptOffer = vi.fn();
const declineOffer = vi.fn();

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/hooks/use-orders", () => ({
  useAnswerOffer: () => ({
    acceptOffer,
    declineOffer,
    accepting: false,
    declining: false,
  }),
  useProposeOrderPrice: () => ({ proposeOrderPrice: vi.fn(), loading: false }),
}));

function offer(overrides: Partial<GqlOrderOffer> = {}): GqlOrderOffer {
  return {
    id: "f1",
    authorId: "u-designer",
    amount: 60000,
    deadline: "2027-03-01T12:00:00Z",
    message: null,
    state: "open",
    createdAt: "2026-12-30T10:00:00Z",
    ...overrides,
  };
}

function renderOffers(
  viewerId: string,
  offers: GqlOrderOffer[],
  overrides: Partial<GqlOrderDetail> = {}
) {
  const onChanged = vi.fn();
  render(
    <OrderOffers
      order={
        {
          id: "o1",
          status: "pending",
          clientId: "u-client",
          designerId: "u-designer",
          client: { id: "u-client", fullName: "Kofi Mensah" },
          designer: { id: "u-designer", fullName: "Ama Owusu" },
          deadline: "2027-02-05T12:00:00Z",
          offers,
          ...overrides,
        } as GqlOrderDetail
      }
      viewerId={viewerId}
      onChanged={onChanged}
    />
  );
  return onChanged;
}

const accept = () => screen.queryByRole("button", { name: "Accept" });

beforeEach(() => {
  acceptOffer.mockReset();
  declineOffer.mockReset();
});

describe("OrderOffers", () => {
  it("lists the history newest first with who made each offer", () => {
    renderOffers("u-client", [
      offer({ id: "f1", state: "countered" }),
      offer({
        id: "f2",
        authorId: "u-client",
        amount: 55000,
        deadline: null,
        state: "accepted",
      }),
    ]);

    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(/550.*You.*Accepted/);
    expect(rows[1]).toHaveTextContent(
      /600.*by 1 Mar 2027.*Ama Owusu.*Countered/
    );
    expect(accept()).not.toBeInTheDocument();
  });

  it("accepts the offer that is shown", async () => {
    acceptOffer.mockResolvedValue({});
    const user = userEvent.setup();
    const onChanged = renderOffers("u-client", [offer()]);

    await user.click(accept()!);

    expect(acceptOffer).toHaveBeenCalledWith("f1");
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("declines the offer that is shown", async () => {
    declineOffer.mockResolvedValue({});
    const user = userEvent.setup();
    renderOffers("u-client", [offer()]);

    await user.click(screen.getByRole("button", { name: "Decline" }));

    expect(declineOffer).toHaveBeenCalledWith("f1");
  });

  it("opens the offer form at the price being countered", async () => {
    const user = userEvent.setup();
    renderOffers("u-client", [offer()]);

    await user.click(screen.getByRole("button", { name: "Counter" }));

    expect(await screen.findByLabelText("Your price (GHS)")).toHaveValue(600);
  });

  it("shows why an older offer can't be accepted", async () => {
    acceptOffer.mockRejectedValue(
      new Error("This offer is no longer open. Refresh to see the latest one.")
    );
    const user = userEvent.setup();
    const onChanged = renderOffers("u-client", [offer()]);

    await user.click(accept()!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This offer is no longer open. Refresh to see the latest one."
    );
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("gives no answer buttons to its author, a team member, or on an ended order", () => {
    renderOffers("u-designer", [offer()]);
    renderOffers("u-member", [offer()]);
    renderOffers("u-client", [offer()], { status: "delivered" });

    expect(accept()).not.toBeInTheDocument();
  });

  it("treats an offer with no author as the designer's", () => {
    renderOffers("u-client", [offer({ authorId: null })]);

    expect(screen.getByRole("listitem")).toHaveTextContent("Ama Owusu");
    expect(accept()).toBeInTheDocument();
  });
});
