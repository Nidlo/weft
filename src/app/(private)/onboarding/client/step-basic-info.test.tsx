import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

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

  it("asks for nothing more when the user signed in with email", () => {
    // The phone is added on its own onboarding step, and the email the
    // user signed in with is never asked for again.
    authUser.mockReturnValue({ phone: null, email: "ama@example.com" });
    render(<StepBasicInfo />);
    expect(screen.queryByTestId("country-phone-input")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/for receipts and notifications/i)
    ).not.toBeInTheDocument();
  });

  it("asks for at least 2 letters once a name field is left short", () => {
    authUser.mockReturnValue({ phone: null, email: "ama@example.com" });
    render(<StepBasicInfo />);
    const firstName = screen.getByLabelText("First name");
    expect(firstName).not.toHaveAttribute("aria-invalid");
    fireEvent.blur(firstName);
    expect(firstName).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Enter at least 2 letters")).toBeInTheDocument();
    expect(screen.getAllByText("Mandatory")).toHaveLength(2);
  });

  it("shows no error for a name that is long enough", () => {
    authUser.mockReturnValue({ phone: null, email: "ama@example.com" });
    onboardingStore.mockReturnValue({
      firstName: "Ko",
      lastName: "",
      setField: vi.fn(),
    });
    render(<StepBasicInfo />);
    const firstName = screen.getByLabelText("First name");
    fireEvent.blur(firstName);
    expect(firstName).not.toHaveAttribute("aria-invalid");
  });
});
