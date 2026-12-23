import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const replaceSpy = vi.fn();
let pathname = "/auth";
let authState = {
  user: null as { isOnboarded: boolean } | null,
  isAuthenticated: false,
  isLoading: false,
  _hasHydrated: true,
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceSpy, push: vi.fn() }),
  usePathname: () => pathname,
}));

vi.mock("next/dynamic", () => ({
  default: () =>
    function LookbookStub() {
      return <div data-testid="lookbook" />;
    },
}));

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: (selector: (s: typeof authState) => unknown) =>
    selector(authState),
}));

vi.mock("@/components/ui/theme-toggle", () => ({
  ThemeToggle: () => <button type="button">Toggle theme</button>,
}));

import AuthLayout from "./layout";

describe("AuthLayout", () => {
  beforeEach(() => {
    pathname = "/auth";
    authState = {
      user: null,
      isAuthenticated: false,
      isLoading: false,
      _hasHydrated: true,
    };
  });

  afterEach(() => {
    cleanup();
    replaceSpy.mockReset();
  });

  it("renders the page card with a back-to-home link", () => {
    render(
      <AuthLayout>
        <h1>Welcome back.</h1>
      </AuthLayout>
    );

    expect(screen.getByRole("heading", { name: "Welcome back." })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Back to home" }).getAttribute("href")
    ).toBe("/");
  });

  it("shows the lookbook beside the card on desktop only, with no marquee", () => {
    render(
      <AuthLayout>
        <h1>Welcome back.</h1>
      </AuthLayout>
    );

    const panel = screen.getByTestId("auth-lookbook-panel");
    expect(panel.getAttribute("aria-hidden")).toBe("true");
    expect(panel.className).toContain("hidden");
    expect(panel.className).toContain("lg:flex");
    expect(screen.getAllByTestId("lookbook")).toHaveLength(2);
    expect(panel.querySelectorAll("[data-testid=lookbook]")).toHaveLength(2);
  });

  it("sends a signed-in, onboarded user from /auth to the dashboard", () => {
    authState = {
      user: { isOnboarded: true },
      isAuthenticated: true,
      isLoading: false,
      _hasHydrated: true,
    };
    render(
      <AuthLayout>
        <h1>Welcome back.</h1>
      </AuthLayout>
    );

    expect(replaceSpy).toHaveBeenCalledWith("/dashboard");
  });
});
