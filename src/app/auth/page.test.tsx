import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const socialLoginSpy = vi.fn<(args: unknown) => Promise<unknown>>();
const pushSpy = vi.fn();
const setUserSpy = vi.fn();
const toastError = vi.fn();
let legacyPhoneLogin = false;
let guestLoading = false;

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [socialLoginSpy, { loading: false }],
  useQuery: () => ({
    data: { authOptions: { legacyPhoneLogin } },
    loading: false,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushSpy, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/dynamic", () => ({
  default: () =>
    function GoogleStub({ onToken }: { onToken: (token: string) => void }) {
      return (
        <button type="button" onClick={() => onToken("google-token")}>
          Continue with Google
        </button>
      );
    },
}));

vi.mock("@/lib/hooks/use-guest-guard", () => ({
  useGuestGuard: () => ({ isGuest: true, isLoading: guestLoading }),
}));

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(selector: (s: { setUser: typeof setUserSpy }) => T) =>
    selector({ setUser: setUserSpy }),
}));

vi.mock("@/lib/auth/auth-user", () => ({
  meToAuthUser: (u: unknown) => u,
  refreshAuthUser: () => Promise.resolve(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: (m: string) => toastError(m),
    info: vi.fn(),
  },
}));

import AuthPage from "./page";

const signedInUser = {
  id: "u1",
  isOnboarded: false,
  tourProgress: null,
};

beforeEach(() => {
  socialLoginSpy.mockReset();
  pushSpy.mockReset();
  toastError.mockReset();
  legacyPhoneLogin = false;
  guestLoading = false;
  sessionStorage.clear();
});

describe("AuthPage", () => {
  it("offers Google, Apple and email, and no phone field", () => {
    render(<AuthPage />);
    expect(
      screen.getByRole("heading", { name: /welcome to nidlo/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue with apple/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /continue with email/i })
    ).toHaveAttribute("href", "/auth/email");
    expect(screen.queryByLabelText(/phone/i)).not.toBeInTheDocument();
  });

  it("shows the phone link only while phone sign-in is still offered", () => {
    const { unmount } = render(<AuthPage />);
    expect(
      screen.queryByRole("link", { name: /sign in with your phone/i })
    ).not.toBeInTheDocument();
    unmount();

    legacyPhoneLogin = true;
    render(<AuthPage />);
    expect(
      screen.getByRole("link", { name: /sign in with your phone/i })
    ).toHaveAttribute("href", "/auth/phone");
  });

  it("sends a new Google user to role selection", async () => {
    socialLoginSpy.mockResolvedValue({
      data: {
        socialLogin: {
          isNew: true,
          claimedOrdersCount: 0,
          claimedMeasurementsCount: 0,
          user: signedInUser,
        },
      },
    });

    render(<AuthPage />);
    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i })
    );

    await waitFor(() => expect(pushSpy).toHaveBeenCalledWith("/auth/role"));
    expect(socialLoginSpy).toHaveBeenCalledWith({
      variables: { provider: "google", token: "google-token" },
    });
  });

  it("sends an onboarded user to the page they came for", async () => {
    sessionStorage.setItem("nidlo:auth:next", "/orders/abc");
    socialLoginSpy.mockResolvedValue({
      data: {
        socialLogin: {
          isNew: false,
          claimedOrdersCount: 0,
          claimedMeasurementsCount: 0,
          user: { ...signedInUser, isOnboarded: true },
        },
      },
    });

    render(<AuthPage />);
    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i })
    );

    await waitFor(() => expect(pushSpy).toHaveBeenCalledWith("/orders/abc"));
  });

  it("holds each button's height with a skeleton while the session is checked", () => {
    guestLoading = true;
    const { container } = render(<AuthPage />);

    const blocks = [
      ...container.querySelectorAll('[data-slot="skeleton"]'),
    ].filter((el) => !el.className.includes("h-px"));
    expect(blocks).toHaveLength(3);
    for (const el of blocks) {
      expect(el.className).toContain("h-13");
    }
  });

  it("shows a friendly message when sign-in fails", async () => {
    socialLoginSpy.mockRejectedValue(
      new TypeError("fetch failed: ECONNREFUSED 10.0.0.1")
    );

    render(<AuthPage />);
    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i })
    );

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(toastError.mock.calls[0][0]).not.toMatch(/ECONNREFUSED/);
    expect(pushSpy).not.toHaveBeenCalled();
  });
});
