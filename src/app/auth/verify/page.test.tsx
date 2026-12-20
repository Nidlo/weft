import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

// Mock Apollo's react bindings BEFORE importing the component so each test
// can drive useMutation behavior independently.
const verifyOtpMutationSpy =
  vi.fn<
    (args: { variables: { phone: string; code: string } }) => Promise<unknown>
  >();
const requestOtpMutationSpy =
  vi.fn<(args: { variables: { phone: string } }) => Promise<unknown>>();
let verifyLoading = false;

vi.mock("@apollo/client/react", () => ({
  useMutation: (doc: unknown) => {
    // Distinguish by the operation source string - VERIFY_OTP and REQUEST_OTP
    // are the only two mutations the verify page uses.
    const text =
      typeof doc === "object" && doc !== null && "loc" in doc
        ? String(
            (doc as { loc?: { source?: { body?: string } } }).loc?.source
              ?.body ?? ""
          )
        : "";
    if (text.includes("verifyOtp")) {
      return [verifyOtpMutationSpy, { loading: verifyLoading }];
    }
    return [requestOtpMutationSpy, { loading: false }];
  },
  useQuery: () => ({ data: undefined, loading: false }),
}));

const routerPushSpy = vi.fn<(href: string) => void>();
const routerReplaceSpy = vi.fn<(href: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushSpy,
    replace: routerReplaceSpy,
    back: vi.fn(),
  }),
}));

const setUserSpy = vi.fn<(...args: unknown[]) => void>();

vi.mock("@/lib/hooks/use-guest-guard", () => ({
  useGuestGuard: () => ({ isGuest: true, isLoading: false }),
}));

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(selector: (s: { setUser: typeof setUserSpy }) => T) =>
    selector({ setUser: setUserSpy }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import VerifyOtpPage from "./page";

const PHONE = "+233557560032";

function typeCode(code: string): void {
  const inputs = screen.getAllByRole("textbox");
  for (let i = 0; i < code.length; i++) {
    fireEvent.change(inputs[i], { target: { value: code[i] } });
  }
}

beforeEach(() => {
  verifyOtpMutationSpy.mockReset();
  requestOtpMutationSpy.mockReset();
  routerPushSpy.mockReset();
  routerReplaceSpy.mockReset();
  setUserSpy.mockReset();
  verifyLoading = false;
  sessionStorage.setItem("nidlo:auth:pendingPhone", PHONE);
});

describe("VerifyOtpPage", () => {
  it("auto-submits when all 6 digits are typed", async () => {
    verifyOtpMutationSpy.mockResolvedValue({
      data: {
        verifyOtp: {
          isNew: true,
          user: {
            id: "u-1",
            firstName: null,
            lastName: null,
            fullName: null,
            phone: PHONE,
            email: null,
            avatarUrl: null,
            city: null,
            isDesigner: false,
            isOnboarded: false,
          },
        },
      },
    });

    render(<VerifyOtpPage />);
    typeCode("123456");

    await waitFor(() => {
      expect(verifyOtpMutationSpy).toHaveBeenCalledTimes(1);
    });
    expect(verifyOtpMutationSpy).toHaveBeenCalledWith({
      variables: { phone: PHONE, code: "123456" },
    });
  });

  it("routes a new user to /auth/role on success", async () => {
    verifyOtpMutationSpy.mockResolvedValue({
      data: {
        verifyOtp: {
          isNew: true,
          user: {
            id: "u-1",
            firstName: null,
            lastName: null,
            fullName: null,
            phone: PHONE,
            email: null,
            avatarUrl: null,
            city: null,
            isDesigner: false,
            isOnboarded: false,
          },
        },
      },
    });

    render(<VerifyOtpPage />);
    typeCode("654321");

    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/auth/role");
    });
    expect(setUserSpy).toHaveBeenCalledTimes(1);
  });

  it("routes an onboarded user to /dashboard on success", async () => {
    verifyOtpMutationSpy.mockResolvedValue({
      data: {
        verifyOtp: {
          isNew: false,
          user: {
            id: "u-2",
            firstName: "Kofi",
            lastName: "Mensah",
            fullName: "Kofi Mensah",
            phone: PHONE,
            email: null,
            avatarUrl: null,
            city: "Accra",
            isDesigner: false,
            isOnboarded: true,
          },
        },
      },
    });

    render(<VerifyOtpPage />);
    typeCode("111222");

    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("routes a phone-only account to add an email before anything else", async () => {
    verifyOtpMutationSpy.mockResolvedValue({
      data: {
        verifyOtp: {
          isNew: false,
          requiresEmail: true,
          user: {
            id: "u-3",
            firstName: "Ama",
            lastName: "Owusu",
            fullName: "Ama Owusu",
            phone: PHONE,
            email: null,
            avatarUrl: null,
            city: "Accra",
            isDesigner: false,
            isOnboarded: true,
          },
        },
      },
    });

    render(<VerifyOtpPage />);
    typeCode("333444");

    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/auth/add-email");
    });
  });

  it("clears the digits and stays on the page after a wrong attempt, allowing a retry", async () => {
    // Bug B: a wrong attempt must NOT lock the user out of submitting again
    // - they should be able to enter the correct code without resending SMS.
    verifyOtpMutationSpy.mockRejectedValueOnce(
      new Error("Invalid code. 2 attempt(s) remaining.")
    );
    verifyOtpMutationSpy.mockResolvedValueOnce({
      data: {
        verifyOtp: {
          isNew: true,
          user: {
            id: "u-1",
            firstName: null,
            lastName: null,
            fullName: null,
            phone: PHONE,
            email: null,
            avatarUrl: null,
            city: null,
            isDesigner: false,
            isOnboarded: false,
          },
        },
      },
    });

    render(<VerifyOtpPage />);
    typeCode("000000");

    await waitFor(() => {
      expect(verifyOtpMutationSpy).toHaveBeenCalledTimes(1);
    });

    // After the rejection, inputs should be cleared and the page still mounted.
    const inputs = screen.getAllByRole("textbox") as HTMLInputElement[];
    await waitFor(() => {
      expect(inputs.every((i) => i.value === "")).toBe(true);
    });
    expect(routerPushSpy).not.toHaveBeenCalled();

    // Second attempt with the correct code - must succeed.
    typeCode("123456");

    await waitFor(() => {
      expect(verifyOtpMutationSpy).toHaveBeenCalledTimes(2);
    });
    expect(verifyOtpMutationSpy).toHaveBeenLastCalledWith({
      variables: { phone: PHONE, code: "123456" },
    });
    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/auth/role");
    });
  });

  it("does not double-submit the same code (idempotency guard)", async () => {
    // Bug B variant: defensive guard against React render duplication / fast
    // paste collapsing into a duplicate auto-submit. The first call wins;
    // the second response would say "expired" (since the OTP key is
    // deleted on success) and the user would think the correct code
    // was rejected. The submitting ref prevents the second fire.
    const deferred: { resolve?: (v: unknown) => void } = {};
    verifyOtpMutationSpy.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          deferred.resolve = resolve;
        })
    );

    render(<VerifyOtpPage />);
    typeCode("999999");
    // Simulate a second autosubmit attempt by re-typing the same code
    // before the first promise resolves. With the guard, only the first
    // call should reach Apollo.
    typeCode("999999");

    expect(verifyOtpMutationSpy).toHaveBeenCalledTimes(1);

    // Release the in-flight promise to clean up the test.
    deferred.resolve?.({
      data: {
        verifyOtp: {
          isNew: true,
          user: {
            id: "u-1",
            firstName: null,
            lastName: null,
            fullName: null,
            phone: PHONE,
            email: null,
            avatarUrl: null,
            city: null,
            isDesigner: false,
            isOnboarded: false,
          },
        },
      },
    });
    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalled();
    });
  });

  it("does not re-submit the same code after a failed attempt (post-error dedupe)", async () => {
    // The new defense beyond the `submitting` ref: after a wrong code is
    // rejected and the in-flight flag resets, an auto-submit handler that
    // captured the same code in a stale closure could fire again. Without
    // the dedupe, that second call inflates the failed-attempts counter
    // server-side - three of those triggers lockout, which deletes the
    // otpKey. After lockout expires, the user's NEXT correct attempt then
    // hits "Verification code expired" because the key is gone. Same-code
    // resubmits must be dropped client-side.
    verifyOtpMutationSpy.mockRejectedValue(
      new Error("Invalid code. 2 attempt(s) remaining.")
    );

    render(<VerifyOtpPage />);
    typeCode("000000");

    await waitFor(() => {
      expect(verifyOtpMutationSpy).toHaveBeenCalledTimes(1);
    });

    // After the rejection, simulate the page autosubmitting the SAME code
    // again (stale closure, fast re-render, etc.). The dedupe should drop it.
    const inputs = screen.getAllByRole("textbox") as HTMLInputElement[];
    await waitFor(() => {
      expect(inputs.every((i) => i.value === "")).toBe(true);
    });
    typeCode("000000");

    // Give the (rejected) microtask queue a chance to flush.
    await new Promise((r) => setTimeout(r, 50));

    expect(verifyOtpMutationSpy).toHaveBeenCalledTimes(1);
  });

  it("marks every box invalid and shows the server message after a wrong code", async () => {
    verifyOtpMutationSpy.mockRejectedValueOnce(
      new CombinedGraphQLErrors({
        errors: [{ message: "Invalid code. 2 attempt(s) remaining." }],
      })
    );

    render(<VerifyOtpPage />);
    typeCode("000000");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid code. 2 attempt(s) remaining."
    );
    const inputs = screen.getAllByRole("textbox");
    for (const input of inputs) {
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", "otp-error");
    }

    fireEvent.change(inputs[0], { target: { value: "1" } });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(inputs[0]).not.toHaveAttribute("aria-invalid");
  });

  it("shows a friendly message when the check fails on the network", async () => {
    verifyOtpMutationSpy.mockRejectedValueOnce(new TypeError("fetch failed"));

    render(<VerifyOtpPage />);
    typeCode("000000");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't check your code. Try again."
    );
    expect(screen.queryByText(/fetch failed/)).not.toBeInTheDocument();
  });

  it("counts down on a disabled resend button", () => {
    render(<VerifyOtpPage />);

    expect(
      screen.getByRole("button", { name: "Resend code in 60s" })
    ).toBeDisabled();
  });
});
