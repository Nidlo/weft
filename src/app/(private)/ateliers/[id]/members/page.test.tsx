import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { atelierResult, membersResult, rolesResult, mutateSpy, clearStore } =
  vi.hoisted(() => ({
    atelierResult: { current: {} as Record<string, unknown> },
    membersResult: { current: {} as Record<string, unknown> },
    rolesResult: { current: {} as Record<string, unknown> },
    mutateSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
    clearStore: vi.fn<() => Promise<unknown>>(),
  }));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@apollo/client/react", async () => {
  const atelierDocs = await vi.importActual<
    typeof import("@/lib/graphql/queries/atelier")
  >("@/lib/graphql/queries/atelier");
  return {
    useQuery: (doc: unknown) =>
      doc === atelierDocs.ATELIER
        ? atelierResult.current
        : doc === atelierDocs.ATELIER_ROLES
          ? rolesResult.current
          : membersResult.current,
    useMutation: () => [mutateSpy, { loading: false }],
  };
});
vi.mock("@/lib/graphql/client", () => ({ apolloClient: { clearStore } }));
vi.mock("@/lib/hooks/use-specializations", () => ({
  useSpecializations: () => ({
    specializations: [
      { slug: "beading", name: "Beading" },
      { slug: "kente", name: "Kente" },
    ],
  }),
}));
vi.mock("@/components/atelier/member-details-dialog", () => ({
  MemberDetailsDialog: ({ member }: { member: { name: string } | null }) =>
    member ? <div role="dialog">Editing {member.name}</div> : null,
}));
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
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string;
    onValueChange: (value: string) => void;
    children: React.ReactNode;
  }) => (
    <select
      aria-label="Role"
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  SelectItem: ({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) => <option value={value}>{children}</option>,
}));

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
  viewerPermissions: ["manage_members", "manage_roles"],
};
const owner = {
  userId: "u-owner",
  name: "Ama Owusu",
  avatarUrl: null,
  roleId: "r-owner",
  roleName: "Owner",
  isOwner: true,
  isYou: true,
  joinedAt: null,
  skills: [],
  availability: "available",
  awayUntil: null,
  openWork: 0,
};
const kojo = {
  userId: "u-kojo",
  name: "Kojo",
  avatarUrl: null,
  roleId: "r-designer",
  roleName: "Designer",
  isOwner: false,
  isYou: false,
  joinedAt: null,
  skills: ["beading", "kente"],
  availability: "busy",
  awayUntil: null,
  openWork: 1,
};

const assign = vi.fn<(url: string) => void>();

beforeEach(() => {
  atelierResult.current = { data: { atelier } };
  membersResult.current = { data: { atelierMembers: [owner, kojo] } };
  rolesResult.current = {
    data: {
      atelierRoles: [
        { id: "r-owner", name: "Owner", permissions: [], isDefault: true },
        {
          id: "r-designer",
          name: "Designer",
          permissions: [],
          isDefault: true,
        },
        { id: "r-cutter", name: "Cutter", permissions: [], isDefault: false },
      ],
    },
  };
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

  it("gives a member another role from the picker, never the owner role", async () => {
    render(<AtelierMembersPage />);

    const picker = screen.getByRole("combobox", { name: "Role" });
    expect(picker).toHaveValue("r-designer");
    expect(
      screen.queryByRole("option", { name: "Owner" })
    ).not.toBeInTheDocument();

    fireEvent.change(picker, { target: { value: "r-cutter" } });

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: { atelierId: "a1", userId: "u-kojo", roleId: "r-cutter" },
      })
    );
  });

  it("shows roles as plain tags without the manage-members permission", () => {
    atelierResult.current = {
      data: { atelier: { ...atelier, viewerPermissions: ["view_orders"] } },
    };
    render(<AtelierMembersPage />);

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByText("Designer")).toBeInTheDocument();
  });

  it("shows skills and availability, and Edit only on your own row without the permission", () => {
    atelierResult.current = {
      data: { atelier: { ...atelier, viewerPermissions: ["view_orders"] } },
    };
    render(<AtelierMembersPage />);

    expect(screen.getByText("Busy")).toBeInTheDocument();
    expect(screen.getByText("Beading, Kente")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit your details" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit Kojo" })
    ).not.toBeInTheDocument();
  });

  it("lets a member who manages members edit anyone", () => {
    atelierResult.current = {
      data: { atelier: { ...atelier, viewerPermissions: ["manage_members"] } },
    };
    render(<AtelierMembersPage />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Kojo" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Editing Kojo");
  });

  it("shows the access message to someone removed from the atelier", () => {
    membersResult.current = {
      error: new Error("You no longer have access to this atelier"),
    };
    render(<AtelierMembersPage />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
