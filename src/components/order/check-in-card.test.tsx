import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";

import {
  APPROVE_CHECK_IN,
  POST_CHECK_IN,
  REQUEST_CHECK_IN_CHANGES,
} from "@/lib/graphql/mutations/order";
import type { GqlOrderUpdate, GqlUser } from "@/types/graphql";
import { CheckInCard } from "./check-in-card";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const PENDING: GqlOrderUpdate = {
  id: "ci-1",
  orderId: "o1",
  fromStatus: "finishing",
  toStatus: "finishing",
  notes: "Beading done",
  photos: null,
  updatedBy: { id: "u-kofi", fullName: "Kofi Mensah" } as GqlUser,
  createdAt: "2026-12-30T10:00:00Z",
};

function renderCard(
  props: Partial<React.ComponentProps<typeof CheckInCard>> = {},
  mocks: object[] = []
) {
  return render(
    <MockedProvider mocks={mocks as never}>
      <CheckInCard
        orderId="o1"
        pending={null}
        canPost={false}
        canReview={false}
        onChanged={vi.fn()}
        {...props}
      />
    </MockedProvider>
  );
}

function submitButton(label: string) {
  return Array.from(
    screen.getByRole("dialog").querySelectorAll("button[type=submit]")
  ).find((b) => b.textContent === label) as HTMLButtonElement;
}

describe("CheckInCard", () => {
  it("sends a check-in with a note", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const post = {
      request: {
        query: POST_CHECK_IN,
        variables: { orderId: "o1", note: "Beading done" },
      },
      result: {
        data: { postCheckIn: { __typename: "OrderUpdateType", id: "ci-1" } },
      },
    };
    renderCard({ canPost: true, onChanged }, [post]);

    await user.click(screen.getByRole("button", { name: "Send check-in" }));
    expect(submitButton("Send check-in")).toBeDisabled();
    await user.type(screen.getByLabelText(/Note/), "Beading done");
    await user.click(submitButton("Send check-in"));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("lets a reviewer approve the waiting check-in", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const approve = {
      request: { query: APPROVE_CHECK_IN, variables: { orderId: "o1" } },
      result: {
        data: { approveCheckIn: { __typename: "OrderUpdateType", id: "a-1" } },
      },
    };
    renderCard({ pending: PENDING, canReview: true, onChanged }, [approve]);

    expect(screen.getByText("Check-in from Kofi Mensah")).toBeInTheDocument();
    expect(screen.getByText("Beading done")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("asks for a note before sending a check-in back", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const changes = {
      request: {
        query: REQUEST_CHECK_IN_CHANGES,
        variables: { orderId: "o1", note: "Tighten the hem" },
      },
      result: {
        data: {
          requestCheckInChanges: { __typename: "OrderUpdateType", id: "r-1" },
        },
      },
    };
    renderCard({ pending: PENDING, canReview: true, onChanged }, [changes]);

    await user.click(screen.getByRole("button", { name: "Request changes" }));
    expect(submitButton("Send")).toBeDisabled();
    await user.type(screen.getByLabelText(/Note/), "Tighten the hem");
    await user.click(submitButton("Send"));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("shows the waiting check-in without review buttons to others", () => {
    renderCard({ pending: PENDING, canPost: true });

    expect(screen.getByText("Waiting for review")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Approve" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Send check-in" })
    ).not.toBeInTheDocument();
  });
});
