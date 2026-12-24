import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { useAuthStore } from "@/lib/stores/auth";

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
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import AtelierRolesPage from "./page";

describe("AtelierRolesPage", () => {
  it("lists each role with what it can do", () => {
    useAuthStore.setState({
      user: {
        id: "u-1",
        firstName: null,
        lastName: null,
        fullName: null,
        phone: "",
        email: null,
        avatarUrl: null,
        city: null,
        isDesigner: true,
        isOnboarded: true,
        features: ["ateliers"],
      },
    });
    queryResult.current = {
      data: {
        atelierRoles: [
          {
            id: "r1",
            name: "Owner",
            permissions: ["manage_finance"],
            isDefault: true,
          },
          {
            id: "r2",
            name: "Designer",
            permissions: ["view_orders", "see_materials"],
            isDefault: true,
          },
        ],
      },
    };
    render(<AtelierRolesPage />);

    expect(
      screen.getByRole("heading", { name: "Designer" })
    ).toBeInTheDocument();
    expect(screen.getByText("Manage money and payouts")).toBeInTheDocument();
    expect(screen.getByText("See materials")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to atelier/i })
    ).toHaveAttribute("href", "/ateliers/a1");
  });

  it("shows a safe message when the roles can't load", () => {
    queryResult.current = { error: new Error("boom") };
    render(<AtelierRolesPage />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't load the roles."
    );
  });
});
