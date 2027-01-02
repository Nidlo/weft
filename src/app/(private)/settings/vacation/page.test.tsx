import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const { guard, replace } = vi.hoisted(() => ({
  guard: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("@/lib/hooks/use-auth-guard", () => ({ useAuthGuard: guard }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/settings/vacation-card", () => ({
  VacationCard: () => <div data-testid="vacation-card" />,
}));

import VacationPage from "./page";

function renderAs(isDesigner: boolean, features: string[]) {
  const user = { id: "u-1", isDesigner, features } as unknown as User;
  useAuthStore.setState({ user });
  guard.mockReturnValue({ user, isReady: true });
  render(<VacationPage />);
}

beforeEach(() => replace.mockReset());

describe("VacationPage", () => {
  it("shows a designer their vacation", () => {
    renderAs(true, ["vacation_mode"]);

    expect(screen.getByTestId("vacation-card")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    ["a client", false, ["vacation_mode"]],
    ["a designer while the feature is off", true, []],
  ])("sends %s back to settings", (_, isDesigner, features) => {
    renderAs(isDesigner, features);

    expect(replace).toHaveBeenCalledWith("/settings");
    expect(screen.queryByTestId("vacation-card")).not.toBeInTheDocument();
  });
});
