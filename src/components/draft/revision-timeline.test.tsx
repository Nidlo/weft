import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { RevisionTimeline } from "./revision-timeline";
import type { GqlBlueprintDraftRevision } from "@/types/graphql";

function makeRevision(id: string, message: string): GqlBlueprintDraftRevision {
  return {
    id,
    authorId: "u-client",
    authorRole: "client",
    blueprint: {
      garment_type: "dress",
      occasion: "wedding",
      fabric_type: "lace",
    },
    budgetMin: null,
    budgetMax: 50000,
    proposedDeadline: null,
    message,
    createdAt: "2026-05-16T00:00:00Z",
  };
}

describe("RevisionTimeline", () => {
  it("marks only the newest revision as the latest", () => {
    const { container } = render(
      <RevisionTimeline
        revisions={[
          makeRevision("r1", "First idea"),
          makeRevision("r2", "Shorter sleeves"),
          makeRevision("r3", "Final cut"),
        ]}
      />
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/revision 3/i)).toBeInTheDocument();
    const latest = container.querySelectorAll("[data-latest]");
    expect(latest).toHaveLength(1);
    expect(latest[0]?.closest("li")).toHaveTextContent("Final cut");
  });

  it("says so when there are no revisions", () => {
    render(<RevisionTimeline revisions={[]} />);
    expect(screen.getByText("No revisions yet.")).toBeInTheDocument();
  });
});
