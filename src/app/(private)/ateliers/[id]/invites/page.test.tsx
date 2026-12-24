import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { queryResults, inviteSpy, revokeSpy } = vi.hoisted(() => ({
  queryResults: { current: [] as Record<string, unknown>[] },
  inviteSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
  revokeSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@apollo/client/react", () => {
  let queryCall = 0;
  let mutationCall = 0;
  return {
    useQuery: () => queryResults.current[queryCall++ % 2],
    useMutation: () => [
      mutationCall++ % 2 === 0 ? inviteSpy : revokeSpy,
      { loading: false },
    ],
  };
});
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true }),
}));
vi.mock("@/lib/features", () => ({ useFeature: () => true }));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import AtelierInvitesPage from "./page";

const roles = {
  data: {
    atelierRoles: [
      { id: "r-owner", name: "Owner", permissions: [], isDefault: true },
      { id: "r-designer", name: "Designer", permissions: [], isDefault: true },
    ],
  },
};
const invitations = {
  data: {
    atelierInvitations: [
      {
        id: "i1",
        contact: "kojo@example.com",
        roleName: "Designer",
        status: "pending",
        createdAt: "2026-12-24T10:00:00Z",
        expiresAt: "2026-12-31T10:00:00Z",
      },
      {
        id: "i2",
        contact: null,
        roleName: "Finance",
        status: "used",
        createdAt: "2026-12-20T10:00:00Z",
        expiresAt: "2026-12-27T10:00:00Z",
      },
    ],
  },
};

beforeEach(() => {
  queryResults.current = [roles, invitations];
  inviteSpy.mockReset().mockResolvedValue({
    data: { inviteToAtelier: { link: "/join/tok" } },
  });
  revokeSpy.mockReset().mockResolvedValue({});
});

describe("AtelierInvitesPage", () => {
  it("lists invites with their status and revokes a waiting one", async () => {
    render(<AtelierInvitesPage />);

    expect(screen.getByText("kojo@example.com")).toBeInTheDocument();
    expect(screen.getByText("Open link")).toBeInTheDocument();
    expect(screen.getByText("Joined")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Revoke" })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    await waitFor(() =>
      expect(revokeSpy).toHaveBeenCalledWith({ variables: { id: "i1" } })
    );
  });

  it("waits for a role before creating an invite", () => {
    render(<AtelierInvitesPage />);

    expect(
      screen.getByRole("button", { name: "Create invite" })
    ).toBeDisabled();
  });

  it("shows the server message when the viewer can't manage members", () => {
    queryResults.current = [
      roles,
      {
        error: new Error(
          "You don't have permission to manage this atelier's members"
        ),
      },
    ];
    render(<AtelierInvitesPage />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
