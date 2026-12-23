import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const requestOtpSpy = vi.fn<(args: unknown) => Promise<unknown>>();
const replaceSpy = vi.fn();
let legacyPhoneLogin = true;

const docText = (doc: unknown) =>
  typeof doc === "object" && doc !== null && "loc" in doc
    ? String(
        (doc as { loc?: { source?: { body?: string } } }).loc?.source?.body ??
          ""
      )
    : "";

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [requestOtpSpy, { loading: false }],
  useQuery: (doc: unknown) =>
    docText(doc).includes("authOptions")
      ? { data: { authOptions: { legacyPhoneLogin } }, loading: false }
      : {
          data: {
            countries: [
              {
                id: "gh",
                name: "Ghana",
                iso2: "GH",
                phoneCode: "233",
                emoji: null,
                currency: "GHS",
                currencySymbol: null,
                isActive: true,
                phoneDigits: 10,
                phoneStartsWithZero: true,
                phonePlaceholder: "024 123 4567",
              },
            ],
          },
          loading: false,
        },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: replaceSpy, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/hooks/use-guest-guard", () => ({
  useGuestGuard: () => ({ isGuest: true, isLoading: false }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

import PhoneAuthPage from "./page";

beforeEach(() => {
  requestOtpSpy.mockReset();
  replaceSpy.mockReset();
  legacyPhoneLogin = true;
});

describe("PhoneAuthPage", () => {
  it("explains it is for accounts created with a phone number", () => {
    render(<PhoneAuthPage />);
    expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /sign in with your phone/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /use google, apple or email/i })
    ).toHaveAttribute("href", "/auth");
  });

  it("disables submit until a valid Ghana number is entered", () => {
    render(<PhoneAuthPage />);
    const submit = screen.getByRole("button", {
      name: /send verification code/i,
    });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "0241234567" },
    });
    expect(submit).not.toBeDisabled();
  });

  it("offers no social sign-in here", () => {
    render(<PhoneAuthPage />);
    expect(
      screen.queryByRole("button", { name: /continue with (google|apple)/i })
    ).not.toBeInTheDocument();
  });

  it("sends visitors to /auth once phone sign-in has ended", () => {
    legacyPhoneLogin = false;
    render(<PhoneAuthPage />);
    expect(replaceSpy).toHaveBeenCalledWith("/auth");
    expect(screen.queryByLabelText(/phone number/i)).not.toBeInTheDocument();
  });
});
