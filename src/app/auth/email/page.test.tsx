import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const requestEmailOtpSpy = vi.fn<(args: unknown) => Promise<unknown>>();
const routerPushSpy = vi.fn();

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [requestEmailOtpSpy, { loading: false }],
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushSpy, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/hooks/use-guest-guard", () => ({
  useGuestGuard: () => ({ isGuest: true, isLoading: false }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

import { EmailAuthForm } from "./email-form";

beforeEach(() => {
  requestEmailOtpSpy.mockReset();
  routerPushSpy.mockReset();
  sessionStorage.clear();
});

describe("<EmailAuthForm />", () => {
  it("renders the email input, submit button, and a link back to all sign-in options", () => {
    render(<EmailAuthForm />);
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send verification code/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /see all sign-in options/i })
    ).toBeInTheDocument();
  });

  it("disables submit until the email looks plausible", () => {
    render(<EmailAuthForm />);
    const submit = screen.getByRole("button", {
      name: /send verification code/i,
    });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "ama@example.com" },
    });
    expect(submit).not.toBeDisabled();
  });

  it("dispatches requestEmailOtp + stores the channel marker on submit", async () => {
    // The channel marker is what the verify page reads to pick the
    // right mutation - a missing marker would default to "phone" and
    // route the user's email code through the SMS verifier, which the
    // backend would reject.
    requestEmailOtpSpy.mockResolvedValue({
      data: { requestEmailOtp: { success: true, message: "ok" } },
    });

    render(<EmailAuthForm />);
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "Ama@Example.com" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /send verification code/i })
    );

    await Promise.resolve();
    await Promise.resolve();

    expect(requestEmailOtpSpy).toHaveBeenCalledWith({
      variables: { email: "ama@example.com" },
    });
    expect(sessionStorage.getItem("nidlo:auth:pendingChannel")).toBe("email");
    expect(sessionStorage.getItem("nidlo:auth:pendingEmail")).toBe(
      "ama@example.com"
    );
    expect(routerPushSpy).toHaveBeenCalledWith("/auth/verify");
  });
});
