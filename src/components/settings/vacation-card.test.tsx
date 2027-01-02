import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";
import { addDays, format } from "date-fns";

import { SET_VACATION } from "@/lib/graphql/mutations/profile";
import { MY_VACATION } from "@/lib/graphql/queries/designer";
import { backOnLabel } from "@/lib/utils/vacation";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { VacationCard } from "./vacation-card";

const BACK_ON = format(addDays(new Date(), 10), "yyyy-MM-dd");
const AWAY = `You're away. ${backOnLabel(BACK_ON)}`;

const loaded = (backOn: string | null, waitingOrders = 0) => ({
  request: { query: MY_VACATION },
  result: { data: { myVacation: { backOn, waitingOrders } } },
});

const saved = (backOn: string | null) => ({
  request: { query: SET_VACATION, variables: { backOn } },
  result: { data: { setVacation: { backOn, waitingOrders: 0 } } },
});

function renderCard(...mocks: object[]) {
  render(
    <MockedProvider mocks={mocks as never}>
      <VacationCard />
    </MockedProvider>
  );
}

beforeEach(() => {
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("VacationCard", () => {
  it("starts a vacation with the picked date", async () => {
    renderCard(loaded(null), saved(BACK_ON));

    const start = await screen.findByRole("button", { name: "Start vacation" });
    expect(start).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Return date"), {
      target: { value: BACK_ON },
    });
    fireEvent.click(start);

    expect(await screen.findByText(AWAY)).toBeInTheDocument();
  });

  it("ends a running vacation", async () => {
    renderCard(loaded(BACK_ON), saved(null));

    expect(await screen.findByText(AWAY)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "End vacation" }));

    expect(
      await screen.findByRole("button", { name: "Start vacation" })
    ).toBeInTheDocument();
    expect(screen.queryByText(AWAY)).not.toBeInTheDocument();
  });

  it("says how many orders still need an answer within 24 hours", async () => {
    renderCard(loaded(null, 2));

    expect(
      await screen.findByText(/2 orders are waiting for your answer/)
    ).toHaveTextContent("still declined after 24 hours");
  });

  it("shows the server's reason for a date it refuses", async () => {
    const reason = "Pick a date from tomorrow up to a year ahead.";
    renderCard(loaded(null), {
      request: { query: SET_VACATION, variables: { backOn: "2020-01-01" } },
      result: { errors: [{ message: reason }] },
    });

    fireEvent.change(await screen.findByLabelText("Return date"), {
      target: { value: "2020-01-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Start vacation" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(reason));
    expect(screen.queryByText(/You're away/)).not.toBeInTheDocument();
  });

  it("offers to try again when it can't load", async () => {
    renderCard({
      request: { query: MY_VACATION },
      error: new Error("offline"),
    });

    expect(
      await screen.findByRole("button", { name: "Try again" })
    ).toBeInTheDocument();
  });
});
