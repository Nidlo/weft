import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { rolesResult, atelierResult, mutateSpy, features } = vi.hoisted(() => ({
  rolesResult: { current: {} as Record<string, unknown> },
  atelierResult: { current: {} as Record<string, unknown> },
  mutateSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
  features: { current: ["ateliers", "atelier_roles"] },
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@apollo/client/react", async () => {
  const docs = await vi.importActual<
    typeof import("@/lib/graphql/queries/atelier")
  >("@/lib/graphql/queries/atelier");
  return {
    useQuery: (doc: unknown) =>
      doc === docs.ATELIER ? atelierResult.current : rolesResult.current,
    useMutation: () => [mutateSpy, { loading: false }],
  };
});
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true, user: { id: "u-1" } }),
}));
vi.mock("@/lib/features", () => ({
  useFeature: (key: string) => features.current.includes(key),
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { toast } from "sonner";
import AtelierRolesPage from "./page";

const roles = [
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
  {
    id: "r3",
    name: "Cutter",
    permissions: ["view_orders"],
    isDefault: false,
  },
];

function holding(permissions: string[]) {
  atelierResult.current = {
    data: { atelier: { id: "a1", viewerPermissions: permissions } },
  };
}

beforeEach(() => {
  features.current = ["ateliers", "atelier_roles"];
  rolesResult.current = { data: { atelierRoles: roles } };
  holding(["view_orders", "assign_work", "see_materials", "manage_roles"]);
  mutateSpy.mockReset().mockResolvedValue({});
});

describe("AtelierRolesPage", () => {
  it("lists each role with what it can do", () => {
    render(<AtelierRolesPage />);

    expect(
      screen.getByRole("heading", { name: "Designer" })
    ).toBeInTheDocument();
    expect(screen.getByText("Manage money and payouts")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to atelier/i })
    ).toHaveAttribute("href", "/ateliers/a1");
  });

  it("creates a role from the ticked permissions", async () => {
    render(<AtelierRolesPage />);

    fireEvent.click(screen.getByRole("button", { name: "New role" }));
    fireEvent.change(await screen.findByLabelText(/Role name/), {
      target: { value: " Senior tailor " },
    });
    fireEvent.click(screen.getByLabelText("Assign work to the team"));
    fireEvent.click(screen.getByLabelText("See materials"));
    fireEvent.click(screen.getByRole("button", { name: "Save role" }));

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: {
          atelierId: "a1",
          input: {
            name: "Senior tailor",
            permissions: ["assign_work", "see_materials"],
          },
        },
      })
    );
  });

  it("only lets the viewer tick permissions they hold", async () => {
    render(<AtelierRolesPage />);

    fireEvent.click(screen.getByRole("button", { name: "New role" }));

    expect(
      await screen.findByLabelText("Manage money and payouts")
    ).toBeDisabled();
    expect(screen.getByLabelText("See materials")).toBeEnabled();
  });

  it("offers edit and delete on custom roles only", () => {
    render(<AtelierRolesPage />);

    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByText("Default")).toHaveLength(2);
  });

  it("shows why a role still in use can't be deleted", async () => {
    mutateSpy.mockRejectedValue(
      new Error("Give its members another role first")
    );
    render(<AtelierRolesPage />);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    const buttons = await screen.findAllByRole("button", { name: "Delete" });
    fireEvent.click(buttons[buttons.length - 1]);

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(mutateSpy).toHaveBeenCalledWith({ variables: { id: "r3" } });
  });

  it("hides the editing controls without the manage-roles permission", () => {
    holding(["view_orders"]);
    render(<AtelierRolesPage />);

    expect(
      screen.queryByRole("button", { name: "New role" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit" })
    ).not.toBeInTheDocument();
  });

  it("shows a safe message when the roles can't load", () => {
    rolesResult.current = { error: new Error("boom") };
    render(<AtelierRolesPage />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't load the roles."
    );
  });
});
