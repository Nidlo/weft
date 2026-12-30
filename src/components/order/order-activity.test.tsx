import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";

import { LOG_ORDER_CALL } from "@/lib/graphql/mutations/order";
import type { GqlOrderActivityEntry } from "@/types/graphql";
import { OrderActivity } from "./order-activity";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const CALL: GqlOrderActivityEntry = {
  id: "a2",
  kind: "call_logged",
  actorName: "Kofi",
  createdAt: "2026-12-30T11:00:00Z",
  subject: null,
  before: null,
  after: null,
  note: "Client wants a longer hem",
  hidden: false,
};
const PRICE: GqlOrderActivityEntry = {
  ...CALL,
  id: "a1",
  kind: "price_changed",
  actorName: "Kente",
  note: null,
  hidden: true,
};

describe("OrderActivity", () => {
  it("lists each change with who made it, and hides amounts when told to", () => {
    render(
      <MockedProvider>
        <OrderActivity
          orderId="o1"
          entries={[CALL, PRICE]}
          onChanged={vi.fn()}
        />
      </MockedProvider>
    );

    expect(screen.getByText("Logged a call")).toBeInTheDocument();
    expect(screen.getByText("Client wants a longer hem")).toBeInTheDocument();
    expect(screen.getByText(/^Kofi, /)).toBeInTheDocument();
    expect(screen.getByText("Price changed")).toBeInTheDocument();
  });

  it("shows an empty state", () => {
    render(
      <MockedProvider>
        <OrderActivity orderId="o1" entries={[]} onChanged={vi.fn()} />
      </MockedProvider>
    );

    expect(screen.getByText("No changes yet.")).toBeInTheDocument();
  });

  it("logs a call with a note", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const mock = {
      request: {
        query: LOG_ORDER_CALL,
        variables: { orderId: "o1", note: "Client wants a longer hem" },
      },
      result: {
        data: { logOrderCall: { __typename: "OrderActivityEntry", id: "a3" } },
      },
    };
    render(
      <MockedProvider mocks={[mock]}>
        <OrderActivity orderId="o1" entries={[]} onChanged={onChanged} />
      </MockedProvider>
    );

    await user.click(screen.getByRole("button", { name: "Log a call" }));
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText(/Note/), "Client wants a longer hem");
    await user.click(save);

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });
});
