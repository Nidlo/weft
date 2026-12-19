import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const requestEmailOtpSpy = vi.fn<(args: unknown) => Promise<unknown>>();
const routerPushSpy = vi.fn();
const toastError = vi.fn();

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
  toast: {
    success: vi.fn(),
    error: (m: string) => toastError(m),
    info: vi.fn(),
  },
}));

import { EmailAuthForm } from "./email-form";

beforeEach(() => {
  requestEmailOtpSpy.mockReset();
  routerPushSpy.mockReset();
  toastError.mockReset();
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

  it("shows 'Enter a valid email' on the field when the email is invalid", () => {
    render(<EmailAuthForm />);
    const input = screen.getByLabelText(/email address/i);
    fireEvent.change(input, { target: { value: "bad@" } });
    fireEvent.click(
      screen.getByRole("button", { name: /send verification code/i })
    );

    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveFocus();
    expect(requestEmailOtpSpy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "bad@example.com" } });
    expect(screen.queryByText("Enter a valid email")).not.toBeInTheDocument();
  });

  it("shows a friendly message when the request fails", async () => {
    requestEmailOtpSpy.mockRejectedValue(
      new TypeError("fetch failed: ECONNREFUSED 10.0.0.1")
    );
    render(<EmailAuthForm />);
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "ama@example.com" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /send verification code/i })
    );

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(toastError.mock.calls[0][0]).toBe(
      "Couldn't send your code. Try again."
    );
    expect(routerPushSpy).not.toHaveBeenCalled();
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
