import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const replaceSpy = vi.fn();
const setUserSpy = vi.fn();
const logoutSpy = vi.fn();
let guard = {
  user: {
    id: "u1",
    phone: "+233241234567",
    emailVerifiedAt: null,
    isOnboarded: true,
  } as Record<string, unknown> | null,
  isLoading: false,
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceSpy, push: vi.fn() }),
}));

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => guard,
}));

vi.mock("@/lib/hooks/use-logout", () => ({
  useLogout: () => ({ logout: logoutSpy, loading: false }),
}));

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(selector: (s: { setUser: typeof setUserSpy }) => T) =>
    selector({ setUser: setUserSpy }),
}));

vi.mock("@/components/shared/verified-contact-field", () => ({
  VerifiedContactField: ({
    onVerified,
  }: {
    onVerified: (c: {
      email: string;
      emailVerifiedAt: string;
      phone: string;
      phoneVerifiedAt: null;
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onVerified({
          email: "ama@example.com",
          emailVerifiedAt: "2026-12-12T10:00:00Z",
          phone: "+233241234567",
          phoneVerifiedAt: null,
        })
      }
    >
      Verify email
    </button>
  ),
}));

import AddEmailPage from "./page";

beforeEach(() => {
  replaceSpy.mockReset();
  setUserSpy.mockReset();
  logoutSpy.mockReset();
  sessionStorage.clear();
  guard = {
    user: {
      id: "u1",
      phone: "+233241234567",
      emailVerifiedAt: null,
      isOnboarded: true,
    },
    isLoading: false,
  };
});

describe("AddEmailPage", () => {
  it("asks for an email and offers only sign out besides", () => {
    render(<AddEmailPage />);
    expect(
      screen.getByRole("heading", { name: /add your email/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign out/i })
    ).toBeInTheDocument();
  });

  it("continues to the saved destination once the email is verified", () => {
    sessionStorage.setItem("nidlo:auth:next", "/orders/abc");
    render(<AddEmailPage />);

    fireEvent.click(screen.getByRole("button", { name: /verify email/i }));

    expect(setUserSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "ama@example.com",
        emailVerifiedAt: "2026-12-12T10:00:00Z",
      })
    );
    expect(replaceSpy).toHaveBeenCalledWith("/orders/abc");
  });

  it("sends an account that isn't onboarded to role selection", () => {
    guard = { ...guard, user: { ...guard.user, isOnboarded: false } };
    render(<AddEmailPage />);

    fireEvent.click(screen.getByRole("button", { name: /verify email/i }));

    expect(replaceSpy).toHaveBeenCalledWith("/auth/role");
  });

  it("signs out when asked", () => {
    render(<AddEmailPage />);
    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));
    expect(logoutSpy).toHaveBeenCalled();
  });
});
