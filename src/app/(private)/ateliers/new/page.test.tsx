import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const { createSpy, switchSpy, replaceSpy, guardSpy } = vi.hoisted(() => ({
  createSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
  switchSpy: vi.fn<(...args: unknown[]) => Promise<void>>(),
  replaceSpy: vi.fn<(href: string) => void>(),
  guardSpy: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceSpy }),
}));
vi.mock("@apollo/client/react", () => ({
  useMutation: () => [createSpy, { loading: false }],
}));
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => guardSpy(),
}));
vi.mock("@/lib/context-switch", () => ({
  switchContextAndReload: (...args: unknown[]) => switchSpy(...args),
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import NewAtelierPage from "./page";

const designer: User = {
  id: "u-1",
  firstName: "Kofi",
  lastName: null,
  fullName: "Kofi",
  phone: "",
  email: null,
  avatarUrl: null,
  city: null,
  countryCode: "GH",
  isDesigner: true,
  isOnboarded: true,
  features: ["ateliers"],
};

function renderAs(user: User) {
  useAuthStore.setState({ user });
  guardSpy.mockReturnValue({ user, isReady: true });
  render(<NewAtelierPage />);
}

beforeEach(() => {
  createSpy.mockReset();
  switchSpy.mockReset().mockResolvedValue();
  replaceSpy.mockReset();
});

describe("NewAtelierPage", () => {
  it("creates the atelier, then switches into it on its settings page", async () => {
    createSpy.mockResolvedValue({
      data: { createAtelier: { id: "a1", name: "Kente House" } },
    });
    renderAs(designer);

    fireEvent.change(screen.getByLabelText(/atelier name/i), {
      target: { value: "Kente House" },
    });
    fireEvent.change(screen.getByLabelText(/city/i), {
      target: { value: "Accra" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create atelier/i }));

    await waitFor(() =>
      expect(switchSpy).toHaveBeenCalledWith(
        "organization",
        "a1",
        "/ateliers/a1"
      )
    );
    expect(createSpy).toHaveBeenCalledWith({
      variables: {
        input: {
          name: "Kente House",
          city: "Accra",
          description: null,
          countryCode: "GH",
        },
      },
    });
  });

  it("asks a client to set up a designer profile first", () => {
    renderAs({ ...designer, isDesigner: false });
    expect(
      screen.getByText(/set up a designer profile to create an atelier/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /become a designer/i })
    ).toHaveAttribute("href", "/settings/become-designer");
  });

  it("sends everyone to the dashboard while ateliers are off", () => {
    renderAs({ ...designer, features: [] });
    expect(replaceSpy).toHaveBeenCalledWith("/dashboard");
  });
});
