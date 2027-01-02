import { beforeAll, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";
import { GraphQLError } from "graphql";

import { ATELIER_MEMBERS } from "@/lib/graphql/queries/atelier";
import {
  ASSIGN_ORDER,
  HAND_OFF_ORDER_ASSIGNMENT,
  INVITE_ORDER_COLLABORATOR,
  RELEASE_ORDER_ASSIGNMENT,
  REVOKE_ORDER_COLLABORATOR_INVITE,
} from "@/lib/graphql/mutations/order";
import type {
  GqlOrderAssignment,
  GqlOrderCollaboratorInvite,
} from "@/types/graphql";
import { OrderTeamCard } from "./order-team-card";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/hooks/use-specializations", () => ({
  useSpecializations: () => ({
    specializations: [{ slug: "beading", name: "Beading" }],
  }),
}));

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
  external: false,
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

const ESI: GqlOrderAssignment = {
  ...AMA,
  id: "as-esi",
  assigneeId: "u-esi",
  assigneeName: "Esi",
  instructions: "Embroidery",
  external: true,
};
const PENDING: GqlOrderCollaboratorInvite = {
  id: "inv-1",
  contact: "akos@example.com",
  instructions: "Pressing",
  expiresAt: "2027-01-04T10:00:00Z",
  link: null,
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
          skills: ["beading"],
          availability: "away",
          awayUntil: "2027-01-05",
          openWork: 2,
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
        invites={[]}
        atelierId="a1"
        canAssign
        steps={[]}
        viewerId="u-ama"
        handOffTo={[]}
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
    renderCard({ canAssign: false, invites: [PENDING] });
    expect(screen.queryByRole("button", { name: /assign/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /release/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /invite/i })).toBeNull();
    expect(screen.queryByText("akos@example.com")).toBeNull();
  });

  it("marks someone from outside the atelier", () => {
    renderCard({ assignments: [AMA, ESI] });
    expect(screen.getAllByText("Outside")).toHaveLength(1);
  });

  it("invites a designer from outside and shows the link to send", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const invited = {
      request: {
        query: INVITE_ORDER_COLLABORATOR,
        variables: {
          orderId: "o1",
          contact: "esi@example.com",
          instructions: "Beading",
        },
      },
      result: {
        data: {
          inviteOrderCollaborator: {
            __typename: "OrderCollaboratorInvite",
            id: "inv-2",
            link: "/work/tok",
          },
        },
      },
    };
    renderCard({ onChanged, atelierId: null }, [invited]);

    expect(screen.queryByRole("button", { name: "Assign someone" })).toBeNull();
    await user.click(
      screen.getByRole("button", { name: "Invite from outside" })
    );
    await user.type(screen.getByLabelText(/Email or phone/), "esi@example.com");
    await user.type(screen.getByLabelText(/Task/), "Beading");
    await user.click(screen.getByRole("button", { name: "Create invite" }));

    expect(
      await screen.findByTestId("collaborator-invite-link")
    ).toHaveTextContent(/\/work\/tok$/);
    expect(onChanged).toHaveBeenCalled();
  });

  it("revokes a pending invite", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const revoked = {
      request: {
        query: REVOKE_ORDER_COLLABORATOR_INVITE,
        variables: { id: "inv-1" },
      },
      result: { data: { revokeOrderCollaboratorInvite: true } },
    };
    renderCard({ onChanged, invites: [PENDING] }, [revoked]);

    expect(screen.getByText("akos@example.com")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Revoke invite for akos@example.com" })
    );

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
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
        variables: {
          orderId: "o1",
          userId: "u-esi",
          instructions: "Bead it",
          stepId: null,
          stage: null,
        },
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
    const option = await screen.findByRole("option", { name: /Esi/ });
    expect(option).toHaveTextContent("Beading · 2 open · Away until 5 Jan");
    await user.click(option);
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

  it("labels each person's stage and shows who handed off to whom", () => {
    const amaDone: GqlOrderAssignment = {
      ...AMA,
      stage: "sewing",
      releasedAt: "2026-12-29T10:00:00Z",
    };
    const kofiNext: GqlOrderAssignment = {
      ...KOFI,
      stage: "finishing",
      instructions: "Hem is pinned",
      createdAt: "2026-12-30T09:00:00Z",
      handedFromId: AMA.id,
    };
    renderCard({ assignments: [amaDone, kofiNext], canAssign: false });

    expect(screen.getByText("Finishing")).toBeInTheDocument();
    expect(
      screen.getByText(/Sewing done by Ama, handed to Kofi, 30 Dec/)
    ).toBeInTheDocument();
    expect(screen.getAllByText("Hem is pinned")).toHaveLength(2);
  });

  it("shows Hand off only to the person on the current stage", () => {
    renderCard({ assignments: [{ ...AMA, stage: "sewing" }], handOffTo: [] });
    expect(
      screen.queryByRole("button", { name: "Hand off" })
    ).not.toBeInTheDocument();
  });

  it("hands the stage off to a member with a note", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const handOff = {
      request: {
        query: HAND_OFF_ORDER_ASSIGNMENT,
        variables: { id: AMA.id, toUserId: "u-kofi", note: "Hem is pinned" },
      },
      result: {
        data: {
          handOffOrderAssignment: {
            __typename: "OrderAssignment",
            id: "as-next",
          },
        },
      },
    };
    renderCard(
      {
        assignments: [{ ...AMA, stage: "sewing" }],
        canAssign: false,
        handOffTo: [{ userId: "u-kofi", name: "Kofi" }],
        onChanged,
      },
      [handOff]
    );

    await user.click(screen.getByRole("button", { name: "Hand off" }));
    await user.click(screen.getByRole("combobox", { name: "Hand off to" }));
    await user.click(await screen.findByRole("option", { name: "Kofi" }));
    await user.type(screen.getByLabelText(/Note/), "Hem is pinned");
    const dialog = screen.getByRole("dialog");
    await user.click(
      Array.from(dialog.querySelectorAll("button")).find(
        (b) =>
          b.textContent === "Hand off" && b.getAttribute("type") === "submit"
      )!
    );

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });
});
