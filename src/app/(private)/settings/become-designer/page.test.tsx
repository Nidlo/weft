import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const useAuthGuardSpy = vi.fn();
const replaceSpy = vi.fn<(href: string) => void>();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceSpy, back: vi.fn() }),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [vi.fn(), { loading: false }],
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import BecomeDesignerPage from "./page";

const client: User = {
  id: "u-1",
  firstName: "Ama",
  lastName: null,
  fullName: "Ama",
  phone: "",
  email: null,
  avatarUrl: null,
  city: null,
  isDesigner: false,
  isOnboarded: true,
  features: ["account_switcher"],
};

beforeEach(() => {
  useAuthGuardSpy.mockReset();
  replaceSpy.mockReset();
});

function renderAs(user: User) {
  useAuthStore.setState({ user });
  useAuthGuardSpy.mockReturnValue({ user, isReady: true });
  render(<BecomeDesignerPage />);
}

describe("BecomeDesignerPage", () => {
  it("asks a client for the designer invite code", () => {
    renderAs(client);
    expect(
      screen.getByRole("heading", { name: /enter your designer invite/i })
    ).toBeInTheDocument();
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it("sends a designer back to settings", () => {
    renderAs({ ...client, isDesigner: true });
    expect(replaceSpy).toHaveBeenCalledWith("/settings");
  });

  it("sends everyone back to settings while the account switcher is off", () => {
    renderAs({ ...client, features: [] });
    expect(replaceSpy).toHaveBeenCalledWith("/settings");
    expect(
      screen.queryByRole("heading", { name: /enter your designer invite/i })
    ).not.toBeInTheDocument();
  });
});
