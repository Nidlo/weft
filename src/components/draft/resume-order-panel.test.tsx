import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { ResumeOrderPanel } from "./resume-order-panel";
import type { GqlBlueprintDraft } from "@/types/graphql";

const resumeSpy = vi.fn();
const pushSpy = vi.fn();

vi.mock("@/lib/hooks/use-orders", () => ({
  useResumeOrder: () => ({
    resumeOrder: (...args: unknown[]) => resumeSpy(...args),
    loading: false,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushSpy }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function makeDraft(
  overrides: Partial<GqlBlueprintDraft> = {}
): GqlBlueprintDraft {
  return {
    id: "d-1",
    initiatorId: "u-client",
    initiatorRole: "client",
    clientId: "u-client",
    designerId: "u-designer",
    blueprint: {
      garment_type: "dress",
      occasion: "wedding",
      fabric_type: "lace",
    },
    budgetMin: 15000,
    budgetMax: 50000,
    proposedDeadline: "2026-07-01",
    status: "shared",
    currentTurn: "designer",
    convertedOrderId: null,
    pausedFromOrderId: "o-abc",
    createdAt: "2026-05-16T00:00:00Z",
    updatedAt: "2026-05-16T00:00:00Z",
    ...overrides,
  };
}

describe("ResumeOrderPanel", () => {
  beforeEach(() => {
    resumeSpy.mockReset();
    pushSpy.mockReset();
  });

  it("renders nothing when the draft has no paused order link", () => {
    const { container } = render(
      <ResumeOrderPanel draft={makeDraft({ pausedFromOrderId: null })} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the resume form with the draft's proposed deadline pre-filled", () => {
    render(<ResumeOrderPanel draft={makeDraft()} />);
    expect(screen.getByText(/paused from an order/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/new deadline/i)).toHaveValue("2026-07-01");
  });

  it("calls resumeOrder with the picked deadline and routes to the order", async () => {
    resumeSpy.mockResolvedValue({ id: "o-abc", status: "confirmed" });
    render(<ResumeOrderPanel draft={makeDraft()} />);

    fireEvent.change(screen.getByLabelText(/new deadline/i), {
      target: { value: "2026-08-15" },
    });
    fireEvent.click(screen.getByRole("button", { name: /resume order/i }));

    await waitFor(() => expect(resumeSpy).toHaveBeenCalledTimes(1));
    expect(resumeSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: "o-abc",
        deadline: "2026-08-15",
        budgetMin: 15000,
        budgetMax: 50000,
      })
    );
    expect(pushSpy).toHaveBeenCalledWith("/orders/o-abc");
  });

  it("disables the resume button until a deadline is picked", () => {
    render(<ResumeOrderPanel draft={makeDraft({ proposedDeadline: null })} />);
    const btn = screen.getByRole("button", { name: /resume order/i });
    expect(btn).toBeDisabled();
  });

  it("collapses to a resumed-state note once the draft is converted", () => {
    render(
      <ResumeOrderPanel
        draft={makeDraft({
          status: "converted",
          convertedOrderId: "o-abc",
        })}
      />
    );
    expect(
      screen.getByRole("button", { name: /open order/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^resume order/i })
    ).not.toBeInTheDocument();
  });
});
