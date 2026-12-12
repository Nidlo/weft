import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const authUser = vi.fn();
const onboardingStore = vi.fn();

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: authUser(), setUser: vi.fn() }),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [vi.fn(), { loading: false }],
}));

vi.mock("@/lib/stores/client-onboarding", () => ({
  useClientOnboardingStore: () => onboardingStore(),
}));

// CountryPhoneInput runs its own GET_COUNTRIES query. Stub it so this
// test doesn't need an Apollo provider.
vi.mock("@/components/shared/country-phone-input", () => ({
  CountryPhoneInput: ({ id }: { id?: string }) => (
    <input data-testid="country-phone-input" id={id ?? "phone"} />
  ),
}));

import { StepBasicInfo } from "./step-basic-info";

beforeEach(() => {
  authUser.mockReset();
  onboardingStore.mockReset();
  onboardingStore.mockReturnValue({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    setField: vi.fn(),
  });
});

describe("<StepBasicInfo />", () => {
  it("shows the email field when the user signed in with phone", () => {
    // Phone-OTP signup leaves user.phone set + user.email null. The
    // form should ask for email (optional) so the user can add one.
    authUser.mockReturnValue({ phone: "+233241234567", email: null });
    render(<StepBasicInfo />);
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.queryByTestId("country-phone-input")).not.toBeInTheDocument();
  });

  it("shows the phone field when the user signed in with email (no duplicate ask)", () => {
    // Email-OTP signup leaves user.email set + user.phone null. The
    // form should ask for phone (optional) instead of re-asking for
    // the email the user just used to sign in.
    authUser.mockReturnValue({ phone: null, email: "ama@example.com" });
    render(<StepBasicInfo />);
    expect(screen.getByTestId("country-phone-input")).toBeInTheDocument();
    // The email-optional copy ("For receipts and notifications.") must
    // NOT appear in this branch; the phone hint replaces it.
    expect(
      screen.queryByText(/for receipts and notifications/i)
    ).not.toBeInTheDocument();
  });
});
