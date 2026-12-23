import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { DraftActions } from "./draft-actions";
import type { GqlBlueprintDraft } from "@/types/graphql";

const acceptSpy = vi.fn();

vi.mock("@/lib/hooks/use-blueprint-drafts", () => ({
  useAcceptBlueprintDraft: () => ({
    acceptBlueprintDraft: (...args: unknown[]) => acceptSpy(...args),
    loading: false,
  }),
  useConvertBlueprintDraft: () => ({
    convertBlueprintDraft: vi.fn(),
    loading: false,
  }),
  useCloseBlueprintDraft: () => ({
    closeBlueprintDraft: vi.fn(),
    loading: false,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function makeDraft(
  overrides: Partial<GqlBlueprintDraft> = {}
): GqlBlueprintDraft {
  return {
    id: "d-1",
    initiatorId: "u-designer",
    initiatorRole: "designer",
    clientId: "u-client",
    designerId: "u-designer",
    blueprint: {
      garment_type: "dress",
      occasion: "wedding",
      fabric_type: "lace",
    },
    budgetMin: 15000,
    budgetMax: 50000,
    proposedDeadline: null,
    status: "shared",
    currentTurn: "client",
    convertedOrderId: null,
    pausedFromOrderId: null,
    createdAt: "2026-05-16T00:00:00Z",
    updatedAt: "2026-05-16T00:00:00Z",
    ...overrides,
  };
}

describe("DraftActions", () => {
  it("shows a busy state on the pressed action and locks the others", () => {
    acceptSpy.mockReturnValue(new Promise(() => {}));
    render(
      <DraftActions
        draft={makeDraft()}
        viewerParty="client"
        onReviseClick={vi.fn()}
        onChanged={vi.fn()}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Accept this version" })
    );

    const busy = screen.getByRole("button", { name: /accepting/i });
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Revise" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decline" })).toBeDisabled();
  });

  it("offers conversion once the draft is accepted", () => {
    render(
      <DraftActions
        draft={makeDraft({ status: "accepted" })}
        viewerParty="client"
        onReviseClick={vi.fn()}
        onChanged={vi.fn()}
      />
    );
    expect(
      screen.getByRole("button", { name: "Convert to order" })
    ).toBeEnabled();
  });
});
