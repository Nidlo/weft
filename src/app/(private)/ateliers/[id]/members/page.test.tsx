import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { atelierResult, membersResult, mutateSpy, clearStore } = vi.hoisted(
  () => ({
    atelierResult: { current: {} as Record<string, unknown> },
    membersResult: { current: {} as Record<string, unknown> },
    mutateSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
    clearStore: vi.fn<() => Promise<unknown>>(),
  })
);

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@apollo/client/react", async () => {
  const atelierDocs = await vi.importActual<
    typeof import("@/lib/graphql/queries/atelier")
  >("@/lib/graphql/queries/atelier");
  return {
    useQuery: (doc: unknown) =>
      doc === atelierDocs.ATELIER
        ? atelierResult.current
        : membersResult.current,
    useMutation: () => [mutateSpy, { loading: false }],
  };
});
vi.mock("@/lib/graphql/client", () => ({ apolloClient: { clearStore } }));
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

import AtelierMembersPage from "./page";

const atelier = {
  id: "a1",
  name: "Kente House",
  slug: "kente-house",
  description: null,
  logoUrl: null,
  city: null,
  countryCode: "GH",
  isOwner: true,
};
const owner = {
  userId: "u-owner",
  name: "Ama Owusu",
  avatarUrl: null,
  roleName: "Owner",
  isOwner: true,
  isYou: true,
  joinedAt: null,
};
const kojo = {
  userId: "u-kojo",
  name: "Kojo",
  avatarUrl: null,
  roleName: "Designer",
  isOwner: false,
  isYou: false,
  joinedAt: null,
};

const assign = vi.fn<(url: string) => void>();

beforeEach(() => {
  atelierResult.current = { data: { atelier } };
  membersResult.current = { data: { atelierMembers: [owner, kojo] } };
  mutateSpy.mockReset().mockResolvedValue({});
  clearStore.mockReset().mockResolvedValue([]);
  assign.mockReset();
  Object.defineProperty(window, "location", {
    value: { ...window.location, assign },
    writable: true,
  });
});

async function confirmDialog(label: string) {
  const buttons = await screen.findAllByRole("button", { name: label });
  fireEvent.click(buttons[buttons.length - 1]);
}

describe("AtelierMembersPage", () => {
  it("lets the owner remove a member after confirming", async () => {
    render(<AtelierMembersPage />);

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await confirmDialog("Remove");

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: { atelierId: "a1", userId: "u-kojo" },
      })
    );
  });

  it("lets the owner give the atelier to a member", async () => {
    render(<AtelierMembersPage />);

    fireEvent.click(screen.getByRole("button", { name: "Make owner" }));
    await confirmDialog("Make owner");

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: { id: "a1", newOwnerId: "u-kojo" },
      })
    );
  });

  it("lets a member leave and reloads on the dashboard", async () => {
    atelierResult.current = {
      data: { atelier: { ...atelier, isOwner: false } },
    };
    membersResult.current = {
      data: {
        atelierMembers: [
          { ...owner, isYou: false },
          { ...kojo, isYou: true },
        ],
      },
    };
    render(<AtelierMembersPage />);

    expect(
      screen.queryByRole("button", { name: "Remove" })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Leave atelier" }));
    await confirmDialog("Leave");

    await waitFor(() => expect(assign).toHaveBeenCalledWith("/dashboard"));
    expect(mutateSpy).toHaveBeenCalledWith({ variables: { atelierId: "a1" } });
    expect(clearStore).toHaveBeenCalled();
  });

  it("shows the access message to someone removed from the atelier", () => {
    membersResult.current = {
      error: new Error("You no longer have access to this atelier"),
    };
    render(<AtelierMembersPage />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
