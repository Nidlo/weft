import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const useAuthGuardSpy = vi.fn();
const replaceSpy = vi.fn<(href: string) => void>();
const pushSpy = vi.fn<(href: string) => void>();
const becomeDesignerSpy = vi.fn<(options?: unknown) => Promise<unknown>>();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushSpy, replace: replaceSpy, back: vi.fn() }),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [becomeDesignerSpy, { loading: false }],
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
  pushSpy.mockReset();
  becomeDesignerSpy.mockReset();
});

function renderAs(user: User) {
  useAuthStore.setState({ user });
  useAuthGuardSpy.mockReturnValue({ user, isReady: true });
  render(<BecomeDesignerPage />);
}

describe("BecomeDesignerPage", () => {
  it("offers a client to become a designer with one tap, and no code", async () => {
    becomeDesignerSpy.mockResolvedValue({
      data: { becomeDesigner: { id: "d-1" } },
    });
    renderAs(client);
    expect(
      screen.getByRole("heading", { name: /become a designer/i })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/invite code/i)).not.toBeInTheDocument();
    expect(replaceSpy).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: /continue as designer/i })
    );

    await waitFor(() => {
      expect(pushSpy).toHaveBeenCalledWith("/onboarding");
    });
    expect(becomeDesignerSpy).toHaveBeenCalledWith();
  });

  it("sends a designer back to settings", () => {
    renderAs({ ...client, isDesigner: true });
    expect(replaceSpy).toHaveBeenCalledWith("/settings");
  });

  it("sends everyone back to settings while the account switcher is off", () => {
    renderAs({ ...client, features: [] });
    expect(replaceSpy).toHaveBeenCalledWith("/settings");
    expect(
      screen.queryByRole("heading", { name: /become a designer/i })
    ).not.toBeInTheDocument();
  });
});
