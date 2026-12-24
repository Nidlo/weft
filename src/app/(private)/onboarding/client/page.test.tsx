import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

import { useAuthStore, type User } from "@/lib/stores/auth";

const replaceSpy = vi.fn<(href: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceSpy, back: vi.fn() }),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [vi.fn(), { loading: false }],
  useQuery: () => ({ data: undefined, loading: false }),
}));

vi.mock("@/components/shared/onboarding-shell", () => ({
  OnboardingShell: () => <div data-testid="client-onboarding" />,
}));

import ClientOnboardingPage from "./page";

const designer: User = {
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
  isClient: false,
  features: ["account_switcher"],
};

function signIn(user: User) {
  useAuthStore.setState({
    user,
    isAuthenticated: true,
    isLoading: false,
    _hasHydrated: true,
  });
}

beforeEach(() => replaceSpy.mockReset());

describe("ClientOnboardingPage", () => {
  it("lets a designer with no client profile set one up", () => {
    signIn(designer);
    const { getByTestId } = render(<ClientOnboardingPage />);
    expect(getByTestId("client-onboarding")).toBeInTheDocument();
    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it("sends a designer to the dashboard while the account switcher is off", () => {
    signIn({ ...designer, features: [] });
    render(<ClientOnboardingPage />);
    expect(replaceSpy).toHaveBeenCalledWith("/dashboard");
  });

  it("sends an onboarded client to the dashboard", () => {
    signIn({ ...designer, isDesigner: false, isClient: true });
    render(<ClientOnboardingPage />);
    expect(replaceSpy).toHaveBeenCalledWith("/dashboard");
  });
});
