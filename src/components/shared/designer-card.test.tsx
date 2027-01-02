import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import type { DesignerCard as DesignerCardType } from "@/types/graphql";

vi.mock("@/components/shared/save-button", () => ({ SaveButton: () => null }));

import { DesignerCard } from "./designer-card";

const DESIGNER: DesignerCardType = {
  id: "u-1",
  firstName: "Ama",
  lastName: null,
  fullName: "Ama Owusu",
  displayName: "Ama Studio",
  slug: "ama",
  avatarUrl: null,
  city: null,
  specializations: [],
  pricingMin: null,
  pricingMax: null,
  ratingAvg: 4.5,
  totalReviews: 2,
  ordersCompleted: 3,
  isAcceptingOrders: true,
  backOn: null,
  profileCompleteness: 90,
  distance: null,
};

describe("DesignerCard", () => {
  it("shows no order badge while orders are open", () => {
    render(<DesignerCard designer={DESIGNER} />);

    expect(screen.queryByText(/back on|unavailable/i)).not.toBeInTheDocument();
  });

  it.each([
    ["the return date on vacation", "2027-01-12", "Back on 12 Jan"],
    ["Unavailable when there is no date", null, "Unavailable"],
  ])("shows %s", (_, backOn, label) => {
    render(
      <DesignerCard
        designer={{ ...DESIGNER, isAcceptingOrders: false, backOn }}
      />
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
