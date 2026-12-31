import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const { queryResult, mutateSpy, clearStore, guardSpy, switchSpy } = vi.hoisted(
  () => ({
    queryResult: { current: {} as Record<string, unknown> },
    mutateSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
    clearStore: vi.fn<() => Promise<unknown>>(),
    guardSpy: vi.fn(),
    switchSpy: vi.fn<(...args: unknown[]) => Promise<void>>(),
  })
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({ id: "a1" }),
}));
vi.mock("@apollo/client/react", () => ({
  useQuery: () => queryResult.current,
  useMutation: () => [mutateSpy, { loading: false }],
}));
vi.mock("@/lib/graphql/client", () => ({ apolloClient: { clearStore } }));
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => guardSpy(),
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/lib/context-switch", () => ({
  switchContextAndReload: switchSpy,
}));
vi.mock("@/components/earnings/payout-account-manager", () => ({
  PayoutAccountManager: () => <div>Payout accounts list</div>,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import AtelierSettingsPage from "./page";

const user = {
  id: "u-1",
  firstName: "Kofi",
  lastName: null,
  fullName: "Kofi",
  phone: "",
  email: null,
  avatarUrl: null,
  city: null,
  isDesigner: true,
  isOnboarded: true,
  features: ["ateliers"],
} satisfies User;

const atelier = {
  id: "a1",
  name: "Kente House",
  slug: "kente-house",
  description: "Bridal",
  logoUrl: null,
  city: "Accra",
  countryCode: "GH",
  isOwner: true,
};

const assign = vi.fn<(url: string) => void>();

beforeEach(() => {
  useAuthStore.setState({ user });
  guardSpy.mockReturnValue({ user, isReady: true });
  switchSpy.mockReset().mockResolvedValue();
  mutateSpy.mockReset().mockResolvedValue({});
  clearStore.mockReset().mockResolvedValue([]);
  assign.mockReset();
  Object.defineProperty(window, "location", {
    value: { ...window.location, assign },
    writable: true,
  });
});

describe("AtelierSettingsPage", () => {
  it("lets the owner edit the details", async () => {
    queryResult.current = { data: { atelier }, loading: false };
    render(<AtelierSettingsPage />);

    fireEvent.change(screen.getByLabelText(/atelier name/i), {
      target: { value: "Kente House Accra" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: {
          id: "a1",
          input: {
            name: "Kente House Accra",
            city: "Accra",
            description: "Bridal",
          },
        },
      })
    );
  });

  it("closes the atelier after confirming, then reloads on the dashboard", async () => {
    queryResult.current = { data: { atelier }, loading: false };
    render(<AtelierSettingsPage />);

    fireEvent.click(screen.getByRole("button", { name: /^close atelier$/i }));
    const buttons = await screen.findAllByRole("button", {
      name: /^close atelier$/i,
    });
    fireEvent.click(buttons[buttons.length - 1]);

    await waitFor(() => expect(assign).toHaveBeenCalledWith("/dashboard"));
    expect(mutateSpy).toHaveBeenCalledWith({ variables: { id: "a1" } });
    expect(clearStore).toHaveBeenCalled();
  });

  it("shows a member the details without edit controls", () => {
    queryResult.current = {
      data: { atelier: { ...atelier, isOwner: false } },
      loading: false,
    };
    render(<AtelierSettingsPage />);

    expect(screen.getByText("Bridal")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /save changes/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /close atelier/i })
    ).not.toBeInTheDocument();
  });

  it("shows the server message for an atelier the user can't open", () => {
    queryResult.current = {
      loading: false,
      error: new Error("You no longer have access to this atelier"),
    };
    render(<AtelierSettingsPage />);
    expect(screen.getByRole("alert")).toHaveTextContent(/couldn't load/i);
  });

  it("manages the atelier payout account while acting inside the atelier", async () => {
    const inside = { ...user, activeContext: "organization:a1" };
    guardSpy.mockReturnValue({ user: inside, isReady: true });
    queryResult.current = { data: { atelier }, loading: false };
    render(<AtelierSettingsPage />);

    expect(await screen.findByText("Payout accounts list")).toBeInTheDocument();
  });

  it("asks the owner to switch into the atelier before managing its payout account", () => {
    queryResult.current = { data: { atelier }, loading: false };
    render(<AtelierSettingsPage />);

    expect(screen.queryByText("Payout accounts list")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /switch to kente house/i })
    );
    expect(switchSpy).toHaveBeenCalledWith(
      "organization",
      "a1",
      "/ateliers/a1"
    );
  });

  it("hides the payout account from members", () => {
    queryResult.current = {
      data: { atelier: { ...atelier, isOwner: false } },
      loading: false,
    };
    render(<AtelierSettingsPage />);
    expect(
      screen.queryByRole("heading", { name: /payout account/i })
    ).not.toBeInTheDocument();
  });

  it("offers Activity to the owner once atelier roles are on", () => {
    useAuthStore.setState({
      user: { ...user, features: ["ateliers", "atelier_roles"] },
    });
    queryResult.current = { data: { atelier }, loading: false };
    render(<AtelierSettingsPage />);

    expect(screen.getByRole("link", { name: /activity/i })).toHaveAttribute(
      "href",
      "/ateliers/a1/activity"
    );
  });

  it("hides Activity from a member who manages neither members nor roles", () => {
    useAuthStore.setState({
      user: { ...user, features: ["ateliers", "atelier_roles"] },
    });
    queryResult.current = {
      data: {
        atelier: {
          ...atelier,
          isOwner: false,
          viewerPermissions: ["view_orders"],
        },
      },
      loading: false,
    };
    render(<AtelierSettingsPage />);

    expect(
      screen.queryByRole("link", { name: /activity/i })
    ).not.toBeInTheDocument();
  });

  it("offers Insights only with the see-insights permission", () => {
    const member = { ...atelier, isOwner: false };
    queryResult.current = {
      data: { atelier: { ...member, viewerPermissions: ["see_insights"] } },
      loading: false,
    };
    const { unmount } = render(<AtelierSettingsPage />);
    expect(screen.getByRole("link", { name: /insights/i })).toHaveAttribute(
      "href",
      "/ateliers/a1/insights"
    );
    unmount();

    queryResult.current = {
      data: { atelier: { ...member, viewerPermissions: ["view_orders"] } },
      loading: false,
    };
    render(<AtelierSettingsPage />);
    expect(
      screen.queryByRole("link", { name: /insights/i })
    ).not.toBeInTheDocument();
  });

  it.each([
    ["manage_finance", ["ateliers", "atelier_finance"], true],
    ["view_orders", ["ateliers", "atelier_finance"], false],
    ["manage_finance", ["ateliers"], false],
  ])(
    "offers Finance with %s and switches %j: %s",
    (permission, features, offered) => {
      useAuthStore.setState({ user: { ...user, features } });
      queryResult.current = {
        data: {
          atelier: {
            ...atelier,
            isOwner: false,
            viewerPermissions: [permission],
          },
        },
        loading: false,
      };
      render(<AtelierSettingsPage />);

      expect(screen.queryAllByRole("link", { name: /finance/i })).toHaveLength(
        offered ? 1 : 0
      );
    }
  );
});
