import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const { switchSpy, clearStoreSpy, toastError, queryState } = vi.hoisted(() => ({
  switchSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
  clearStoreSpy: vi.fn<() => Promise<unknown>>(),
  toastError: vi.fn<(msg: string) => void>(),
  queryState: { skip: [] as boolean[] },
}));

const contexts = [
  { kind: "client", id: null, name: "Client", logoUrl: null },
  { kind: "designer", id: null, name: "Designer", logoUrl: null },
  { kind: "organization", id: "a1", name: "Kente House", logoUrl: null },
];

vi.mock("@apollo/client/react", () => ({
  useQuery: (_query: unknown, options: { skip?: boolean }) => {
    queryState.skip.push(!!options.skip);
    return { data: options.skip ? undefined : { myContexts: contexts } };
  },
  useMutation: () => [switchSpy, { loading: false }],
}));

vi.mock("@/lib/graphql/client", () => ({
  apolloClient: { clearStore: clearStoreSpy },
}));

vi.mock("sonner", () => ({ toast: { error: toastError } }));

import { ContextSwitcher } from "./context-switcher";

const user: User = {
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
  isClient: true,
  activeContext: "designer",
  features: ["account_switcher"],
};

const assignSpy = vi.fn<(url: string) => void>();

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  switchSpy.mockReset();
  clearStoreSpy.mockReset();
  toastError.mockReset();
  assignSpy.mockReset();
  queryState.skip = [];
  Object.defineProperty(window, "location", {
    value: { ...window.location, assign: assignSpy },
    writable: true,
  });
});

function renderAs(overrides: Partial<User> = {}) {
  useAuthStore.setState({ user: { ...user, ...overrides } });
  return render(<ContextSwitcher />);
}

describe("ContextSwitcher", () => {
  it("renders nothing while the account switcher is off", () => {
    const { container } = renderAs({ features: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("names the current personal context without loading the list", () => {
    renderAs();
    expect(
      screen.getByRole("button", { name: /acting as designer/i })
    ).toHaveTextContent("Designer");
    expect(queryState.skip.every(Boolean)).toBe(true);
  });

  it("says which atelier the user is acting as", () => {
    renderAs({ activeContext: "organization:a1" });
    expect(screen.getByRole("button")).toHaveTextContent(
      "Acting as Kente House"
    );
  });

  it("lists personal contexts and ateliers with the current one marked", () => {
    renderAs();
    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByText("Personal")).toBeInTheDocument();
    expect(screen.getByText("Ateliers")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /designer/i })).toHaveAttribute(
      "aria-current",
      "true"
    );
    expect(
      screen.getByRole("option", { name: /kente house/i })
    ).not.toHaveAttribute("aria-current");
  });

  it("switches, clears every cached query and reloads on the dashboard", async () => {
    switchSpy.mockResolvedValue({ data: { switchContext: "organization:a1" } });
    renderAs();
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("option", { name: /kente house/i }));

    await waitFor(() => expect(assignSpy).toHaveBeenCalledWith("/dashboard"));
    expect(switchSpy).toHaveBeenCalledWith({
      variables: { kind: "organization", id: "a1" },
    });
    expect(clearStoreSpy).toHaveBeenCalled();
  });

  it("shows the server message and stays put when a switch is refused", async () => {
    switchSpy.mockRejectedValue(new Error("boom"));
    renderAs();
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("option", { name: /client/i }));

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(assignSpy).not.toHaveBeenCalled();
  });
});
