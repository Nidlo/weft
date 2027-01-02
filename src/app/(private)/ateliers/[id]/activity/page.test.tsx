import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import type { GqlAtelierActivity } from "@/types/graphql";

const { queryResult } = vi.hoisted(() => ({
  queryResult: { current: {} as Record<string, unknown> },
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@apollo/client/react", () => ({
  useQuery: () => queryResult.current,
}));
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true, user: { id: "u-1" } }),
}));
vi.mock("@/lib/features", () => ({ useFeature: () => true }));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import AtelierActivityPage from "./page";

const base: GqlAtelierActivity = {
  id: "l1",
  action: "member_role_changed",
  actorName: "Ama Owusu",
  memberName: "Kofi Mensah",
  oldRole: "Designer",
  newRole: "PA",
  roleName: null,
  permission: null,
  allowed: null,
  orderId: null,
  createdAt: new Date().toISOString(),
};

function showing(entries: GqlAtelierActivity[]) {
  queryResult.current = { data: { atelierActivity: entries } };
  render(<AtelierActivityPage />);
}

describe("AtelierActivityPage", () => {
  it("says who changed whose role, from what to what, and when", () => {
    showing([base]);

    expect(
      screen.getByText(
        "Ama Owusu changed Kofi Mensah's role from Designer to PA"
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/ago$/)).toBeInTheDocument();
  });

  it("describes role edits, order overrides, ownership and membership", () => {
    showing([
      { ...base, id: "1", action: "role_deleted", roleName: "Cutter" },
      {
        ...base,
        id: "2",
        action: "order_permission_changed",
        permission: "see_price",
        allowed: true,
        orderId: "o1",
      },
      {
        ...base,
        id: "3",
        action: "order_permission_changed",
        permission: "see_comments",
        allowed: null,
        orderId: "o2",
      },
      { ...base, id: "4", action: "ownership_transferred" },
      { ...base, id: "5", action: "member_removed" },
      { ...base, id: "6", action: "member_joined", actorName: "Esi" },
    ]);

    expect(
      screen.getByText("Ama Owusu deleted the role Cutter")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Ama Owusu showed the price to Kofi Mensah on an order/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /reset comments for Kofi Mensah on an order to the role default/
      )
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Open order" })[0]
    ).toHaveAttribute("href", "/orders/o1");
    expect(
      screen.getByText("Ama Owusu gave the atelier to Kofi Mensah")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ama Owusu removed Kofi Mensah")
    ).toBeInTheDocument();
    expect(screen.getByText("Esi joined")).toBeInTheDocument();
  });

  it("offers no edit or delete control on a row", () => {
    showing([base]);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows an empty state", () => {
    showing([]);

    expect(screen.getByText("No access changes yet")).toBeInTheDocument();
  });

  it("shows the server's refusal", () => {
    queryResult.current = {
      error: {
        message: "x",
        errors: [
          {
            message: "You don't have permission to see this atelier's activity",
          },
        ],
      },
    };
    render(<AtelierActivityPage />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
