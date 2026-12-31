import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import type { GqlOrderUpdate, GqlUser } from "@/types/graphql";
import { OrderTimeline } from "./order-timeline";

function makeUpdate(
  id: string,
  toStatus: string,
  overrides: Partial<GqlOrderUpdate> = {}
): GqlOrderUpdate {
  return {
    id,
    orderId: "o-1",
    fromStatus: "confirmed",
    toStatus,
    notes: null,
    photos: null,
    updatedBy: { id: "u-2", fullName: "Kojo Atelier" } as GqlUser,
    createdAt: "2026-12-01T10:00:00Z",
    ...overrides,
  };
}

describe("OrderTimeline", () => {
  it("shows an empty state when there are no updates", () => {
    render(<OrderTimeline updates={[]} />);

    expect(screen.getByText(/no updates yet/i)).toBeInTheDocument();
  });

  it("lists the newest update first and marks only it as latest", () => {
    const { container } = render(
      <OrderTimeline
        updates={[
          makeUpdate("u1", "fabric_ready"),
          makeUpdate("u2", "cutting"),
          makeUpdate("u3", "sewing", { notes: "Seams pinned" }),
        ]}
      />
    );

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Sewing");
    expect(items[0]).toHaveTextContent("Seams pinned");
    expect(container.querySelectorAll("[data-latest]")).toHaveLength(1);
    expect(items[0].querySelector("[data-latest]")).not.toBeNull();
  });

  it("tags each update with its status tone", () => {
    render(
      <OrderTimeline
        updates={[makeUpdate("u1", "sewing"), makeUpdate("u2", "ready")]}
      />
    );

    expect(screen.getByText("Sewing")).toHaveAttribute("data-variant", "info");
    expect(screen.getByText("Ready")).toHaveAttribute(
      "data-variant",
      "success"
    );
  });

  it("credits Nidlo for a change nobody made", () => {
    render(
      <OrderTimeline
        updates={[
          makeUpdate("u1", "declined", {
            notes: "No response within 24 hours.",
            updatedBy: null,
          }),
        ]}
      />
    );

    expect(screen.getByRole("listitem")).toHaveTextContent(
      /Declined.*No response within 24 hours\..*Nidlo/
    );
  });

  it("names the order's own stage when an update has one", () => {
    render(
      <OrderTimeline
        updates={[makeUpdate("u1", "finishing", { step: { name: "Bead" } })]}
      />
    );

    expect(screen.getByText("Bead")).toBeInTheDocument();
    expect(screen.queryByText("Finishing")).toBeNull();
  });

  it("names where production started and the stages it skipped", () => {
    render(
      <OrderTimeline
        updates={[
          makeUpdate("u1", "sewing", { skipped: ["fabric_ready", "cutting"] }),
        ]}
      />
    );

    expect(screen.getByText("Started at Sewing")).toBeInTheDocument();
    expect(
      screen.getByText("Skipped: Fabric Ready, Cutting")
    ).toBeInTheDocument();
  });

  it("names skipped stages of the order's own stages", () => {
    render(
      <OrderTimeline
        steps={[
          { id: "s1", name: "Fabric" },
          { id: "s2", name: "Cut" },
        ]}
        updates={[
          makeUpdate("u1", "sewing", {
            step: { name: "Sew" },
            skipped: ["s1", "s2"],
          }),
        ]}
      />
    );

    expect(screen.getByText("Started at Sew")).toBeInTheDocument();
    expect(screen.getByText("Skipped: Fabric, Cut")).toBeInTheDocument();
  });

  it("labels the team's check-ins and their reviews", () => {
    render(
      <OrderTimeline
        updates={[
          makeUpdate("c1", "finishing", {
            fromStatus: "finishing",
            kind: "check_in",
            step: { name: "Bead" },
            notes: "Beading done",
          }),
          makeUpdate("c2", "finishing", {
            fromStatus: "finishing",
            kind: "change_request",
            notes: "Tighten the hem",
          }),
          makeUpdate("c3", "finishing", {
            fromStatus: "finishing",
            kind: "approval",
          }),
        ]}
      />
    );

    expect(screen.getByText("Check-in: Bead")).toBeInTheDocument();
    expect(screen.getByText("Changes requested")).toBeInTheDocument();
    expect(screen.getByText("Tighten the hem")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
  });
});
