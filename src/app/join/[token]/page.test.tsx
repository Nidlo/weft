import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { useAuthStore } from "@/lib/stores/auth";

const { queryResult, acceptSpy, switchSpy } = vi.hoisted(() => ({
  queryResult: { current: {} as Record<string, unknown> },
  acceptSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
  switchSpy: vi.fn<(...args: unknown[]) => Promise<void>>(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ token: "abc123" }),
}));
vi.mock("@apollo/client/react", () => ({
  useQuery: () => queryResult.current,
  useMutation: () => [acceptSpy, { loading: false }],
}));
vi.mock("@/lib/context-switch", () => ({
  switchContextAndReload: switchSpy,
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import JoinAtelierPage from "./page";

const invite = {
  atelierName: "Kente House",
  atelierLogoUrl: null,
  roleName: "Designer",
};

beforeEach(() => {
  acceptSpy.mockReset();
  switchSpy.mockReset().mockResolvedValue();
  useAuthStore.setState({ isAuthenticated: true, _hasHydrated: true });
});

describe("JoinAtelierPage", () => {
  it("joins the atelier and moves into it", async () => {
    queryResult.current = { data: { atelierInvite: invite }, loading: false };
    acceptSpy.mockResolvedValue({
      data: { acceptAtelierInvite: { id: "a1", name: "Kente House" } },
    });
    render(<JoinAtelierPage />);

    expect(screen.getByText(/invited as designer/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Join Kente House" }));

    await waitFor(() =>
      expect(switchSpy).toHaveBeenCalledWith(
        "organization",
        "a1",
        "/ateliers/a1"
      )
    );
    expect(acceptSpy).toHaveBeenCalledWith({ variables: { token: "abc123" } });
  });

  it("asks a signed-out visitor to sign in and come back", () => {
    useAuthStore.setState({ isAuthenticated: false, _hasHydrated: true });
    queryResult.current = { data: { atelierInvite: invite }, loading: false };
    render(<JoinAtelierPage />);

    expect(
      screen.getByRole("link", { name: "Sign in to join" })
    ).toHaveAttribute("href", "/auth?next=%2Fjoin%2Fabc123");
  });

  it("says a used, expired or revoked invite is no longer valid", () => {
    queryResult.current = { data: { atelierInvite: null }, loading: false };
    render(<JoinAtelierPage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This invite is no longer valid"
    );
  });
});
