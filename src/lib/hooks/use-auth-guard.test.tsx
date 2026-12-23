import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

const replaceSpy = vi.fn();
let mockPathname: string = "/orders/abc-123";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceSpy, push: vi.fn(), back: vi.fn() }),
  usePathname: () => mockPathname,
}));

let mockAuthState = {
  user: null as null | {
    isOnboarded: boolean;
    isDesigner: boolean;
    phone?: string;
    emailVerifiedAt?: string | null;
  },
  isAuthenticated: false,
  isLoading: false,
  _hasHydrated: true,
};

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(selector: (s: typeof mockAuthState) => T) =>
    selector(mockAuthState),
}));

import { useAuthGuard } from "./use-auth-guard";

beforeEach(() => {
  replaceSpy.mockReset();
  mockAuthState = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    _hasHydrated: true,
  };
  mockPathname = "/orders/abc-123";
});

describe("useAuthGuard", () => {
  it("redirects unauth users to /auth with ?next= preserving the current path", () => {
    renderHook(() => useAuthGuard());

    expect(replaceSpy).toHaveBeenCalledWith(
      "/auth?next=" + encodeURIComponent("/orders/abc-123")
    );
  });

  it("includes the query string in the captured next", () => {
    mockPathname = "/orders/abc-123";
    window.history.replaceState(null, "", "/orders/abc-123?tab=history");

    renderHook(() => useAuthGuard());
    window.history.replaceState(null, "", "/");

    expect(replaceSpy).toHaveBeenCalledWith(
      "/auth?next=" + encodeURIComponent("/orders/abc-123?tab=history")
    );
  });

  it("does NOT preserve next when the user is already on an auth page (would loop)", () => {
    mockPathname = "/auth";

    renderHook(() => useAuthGuard());

    expect(replaceSpy).toHaveBeenCalledWith("/auth");
  });

  it("does NOT preserve next when caller passes a non-default redirectTo", () => {
    renderHook(() => useAuthGuard({ redirectTo: "/somewhere-else" }));

    expect(replaceSpy).toHaveBeenCalledWith("/somewhere-else");
  });

  it("waits for hydration before redirecting", () => {
    mockAuthState._hasHydrated = false;

    renderHook(() => useAuthGuard());

    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it("does not redirect when the user is authenticated", () => {
    mockAuthState = {
      ...mockAuthState,
      isAuthenticated: true,
      user: { isOnboarded: true, isDesigner: false },
    };

    renderHook(() => useAuthGuard());

    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it("sends a phone-only account to add an email first", () => {
    mockAuthState = {
      ...mockAuthState,
      isAuthenticated: true,
      user: {
        isOnboarded: true,
        isDesigner: false,
        phone: "+233241234567",
        emailVerifiedAt: null,
      },
    };

    const { result } = renderHook(() => useAuthGuard());

    expect(replaceSpy).toHaveBeenCalledWith("/auth/add-email");
    expect(result.current.isReady).toBe(false);
  });

  it("lets the add-email page itself render for a phone-only account", () => {
    mockPathname = "/auth/add-email";
    mockAuthState = {
      ...mockAuthState,
      isAuthenticated: true,
      user: {
        isOnboarded: true,
        isDesigner: false,
        phone: "+233241234567",
        emailVerifiedAt: null,
      },
    };

    const { result } = renderHook(() => useAuthGuard());

    expect(replaceSpy).not.toHaveBeenCalled();
    expect(result.current.isReady).toBe(true);
  });

  it("does not redirect before the email status has loaded, or once it is verified", () => {
    for (const emailVerifiedAt of [undefined, "2026-12-12T10:00:00Z"]) {
      replaceSpy.mockReset();
      mockAuthState = {
        ...mockAuthState,
        isAuthenticated: true,
        user: {
          isOnboarded: true,
          isDesigner: false,
          phone: "+233241234567",
          emailVerifiedAt,
        },
      };

      renderHook(() => useAuthGuard());

      expect(replaceSpy).not.toHaveBeenCalled();
    }
  });
});
