import { beforeAll, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";
import { GraphQLError } from "graphql";

import { ATELIER_MEMBERS } from "@/lib/graphql/queries/atelier";
import {
  ASSIGN_ORDER,
  RELEASE_ORDER_ASSIGNMENT,
} from "@/lib/graphql/mutations/order";
import type { GqlOrderAssignment } from "@/types/graphql";
import { OrderTeamCard } from "./order-team-card";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  // jsdom lacks the pointer-capture and scroll APIs Radix Select calls.
  Element.prototype.scrollIntoView = vi.fn();
  HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
  HTMLElement.prototype.releasePointerCapture = vi.fn();
});

const AMA: GqlOrderAssignment = {
  id: "as-ama",
  assigneeId: "u-ama",
  assigneeName: "Ama",
  assignedByName: "Efua",
  instructions: "Sewing",
  createdAt: "2026-12-20T10:00:00Z",
  releasedAt: null,
};
const KOFI: GqlOrderAssignment = {
  ...AMA,
  id: "as-kofi",
  assigneeId: "u-kofi",
  assigneeName: "Kofi",
  instructions: "Beading",
};
const YAW: GqlOrderAssignment = {
  ...AMA,
  id: "as-yaw",
  assigneeId: "u-yaw",
  assigneeName: "Yaw",
  instructions: "Cutting",
  releasedAt: "2026-12-19T10:00:00Z",
};

const MEMBERS = {
  request: { query: ATELIER_MEMBERS, variables: { atelierId: "a1" } },
  result: {
    data: {
      atelierMembers: [
        {
          __typename: "AtelierMember",
          userId: "u-esi",
          name: "Esi",
          avatarUrl: null,
          roleId: "r1",
          roleName: "PA",
          isOwner: false,
          isYou: false,
          joinedAt: null,
        },
      ],
    },
  },
};

function renderCard(
  props: Partial<React.ComponentProps<typeof OrderTeamCard>> = {},
  mocks: object[] = []
) {
  return render(
    <MockedProvider mocks={mocks as never}>
      <OrderTeamCard
        orderId="o1"
        assignments={[YAW, AMA, KOFI]}
        atelierId="a1"
        canAssign
        onChanged={vi.fn()}
        {...props}
      />
    </MockedProvider>
  );
}

describe("OrderTeamCard", () => {
  it("lists everyone on the order with their task, and who was before", () => {
    renderCard();
    expect(screen.getByText("Ama")).toBeInTheDocument();
    expect(screen.getByText("Sewing")).toBeInTheDocument();
    expect(screen.getByText("Kofi")).toBeInTheDocument();
    expect(screen.getByText("Beading")).toBeInTheDocument();
    expect(screen.getAllByText(/Assigned by Efua/)).toHaveLength(2);
    expect(screen.getByText(/Yaw: Cutting, released/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Assign someone" })
    ).toBeInTheDocument();
  });

  it("releases one person and leaves the others", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const released = {
      request: {
        query: RELEASE_ORDER_ASSIGNMENT,
        variables: { id: "as-kofi" },
      },
      result: { data: { releaseOrderAssignment: true } },
    };
    renderCard({ onChanged }, [released]);

    await user.click(screen.getByRole("button", { name: "Release Kofi" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("hides the controls from a member who cannot assign work", () => {
    renderCard({ canAssign: false });
    expect(screen.queryByRole("button", { name: /assign/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /release/i })).toBeNull();
  });

  it("says nobody is on it when no one is", () => {
    renderCard({ assignments: [] });
    expect(
      screen.getByText("Nobody is on this order yet.")
    ).toBeInTheDocument();
  });

  it("explains the designer-profile refusal", async () => {
    const user = userEvent.setup();
    const refused = {
      request: {
        query: ASSIGN_ORDER,
        variables: { orderId: "o1", userId: "u-esi", instructions: "Bead it" },
      },
      result: {
        errors: [
          new GraphQLError(
            "Esi needs a designer profile to take production work",
            { extensions: { code: "NEEDS_DESIGNER_PROFILE" } }
          ),
        ],
      },
    };
    renderCard({ assignments: [] }, [MEMBERS, refused]);

    await user.click(screen.getByRole("button", { name: "Assign someone" }));
    await user.click(screen.getByRole("combobox", { name: "Member" }));
    await user.click(await screen.findByRole("option", { name: "Esi" }));
    await user.type(screen.getByLabelText(/Instructions/), "Bead it");
    await user.click(screen.getByRole("button", { name: "Assign" }));

    await waitFor(() =>
      expect(
        screen.getByText("Esi needs a designer profile to take production work")
      ).toBeInTheDocument()
    );
    expect(
      screen.getByText("They can add one under Settings, Become a designer.")
    ).toBeInTheDocument();
  });
});
