import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

import { useAuthStore } from "@/lib/stores/auth";

const { queryResult, acceptSpy, pushSpy } = vi.hoisted(() => ({
  queryResult: { current: {} as Record<string, unknown> },
  acceptSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
  pushSpy: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ token: "abc123" }),
  useRouter: () => ({ push: pushSpy }),
}));
vi.mock("@apollo/client/react", () => ({
  useQuery: () => queryResult.current,
  useMutation: () => [acceptSpy, { loading: false }],
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import OrderInvitePage from "./page";

const invite = {
  inviterName: "Kente",
  garment: "kaba",
  instructions: "Beading",
  atelierName: "Kente House",
};

beforeEach(() => {
  acceptSpy.mockReset();
  pushSpy.mockReset();
  useAuthStore.setState({ isAuthenticated: true, _hasHydrated: true });
});

describe("OrderInvitePage", () => {
  it("accepts the invite and opens the order", async () => {
    queryResult.current = {
      data: { orderCollaboratorInvite: invite },
      loading: false,
    };
    acceptSpy.mockResolvedValue({
      data: {
        acceptOrderCollaboratorInvite: { id: "as1", order: { id: "o1" } },
      },
    });
    render(<OrderInvitePage />);

    expect(screen.getByText(/Kente of Kente House asked/)).toBeInTheDocument();
    expect(screen.getByText("Beading")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    await waitFor(() => expect(pushSpy).toHaveBeenCalledWith("/orders/o1"));
    expect(acceptSpy).toHaveBeenCalledWith({ variables: { token: "abc123" } });
  });

  it("shows why the invite was refused, with a way to become a designer", async () => {
    queryResult.current = {
      data: { orderCollaboratorInvite: invite },
      loading: false,
    };
    acceptSpy.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [
          {
            message: "Esi needs a designer profile to take production work",
            extensions: { code: "NEEDS_DESIGNER_PROFILE" },
          },
        ],
      })
    );
    render(<OrderInvitePage />);

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Esi needs a designer profile to take production work"
    );
    expect(
      screen.getByRole("link", { name: "Become a designer" })
    ).toHaveAttribute("href", "/settings/become-designer");
    expect(pushSpy).not.toHaveBeenCalled();
  });

  it("asks a signed-out visitor to sign in and come back", () => {
    useAuthStore.setState({ isAuthenticated: false, _hasHydrated: true });
    queryResult.current = {
      data: { orderCollaboratorInvite: invite },
      loading: false,
    };
    render(<OrderInvitePage />);

    expect(
      screen.getByRole("link", { name: "Sign in to accept" })
    ).toHaveAttribute("href", "/auth?next=%2Fwork%2Fabc123");
  });

  it("says a used, expired or revoked invite is no longer valid", () => {
    queryResult.current = {
      data: { orderCollaboratorInvite: null },
      loading: false,
    };
    render(<OrderInvitePage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This invite is no longer valid"
    );
  });
});
