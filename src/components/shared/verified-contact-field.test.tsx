import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const requestSpy = vi.fn();
const confirmSpy = vi.fn();
let call = 0;

vi.mock("@apollo/client/react", () => ({
  // The component calls useMutation twice: request first, confirm second.
  useMutation: () => {
    call += 1;
    return [call % 2 === 1 ? requestSpy : confirmSpy, { loading: false }];
  },
}));

const { toastError, toastSuccess } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { error: toastError, success: toastSuccess },
}));

vi.mock("@/components/shared/country-phone-input", () => ({
  CountryPhoneInput: () => null,
}));

import { VerifiedContactField } from "./verified-contact-field";

beforeEach(() => {
  call = 0;
  requestSpy.mockReset();
  confirmSpy.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
});

describe("<VerifiedContactField />", () => {
  it("saves a new email only after the emailed code is confirmed", async () => {
    const onVerified = vi.fn();
    requestSpy.mockResolvedValue({
      data: { requestContactChange: { success: true, message: "Code sent." } },
    });
    confirmSpy.mockResolvedValue({
      data: {
        confirmContactChange: {
          phone: null,
          email: "ama@example.com",
          phoneVerifiedAt: null,
          emailVerifiedAt: "2026-12-10T12:00:00Z",
        },
      },
    });

    render(
      <VerifiedContactField
        channel="EMAIL"
        current={null}
        label="Email"
        onVerified={onVerified}
      />
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ama@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    await screen.findByLabelText(/enter the code sent to ama@example.com/i);
    expect(onVerified).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/enter the code/i), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: /verify/i }));

    await waitFor(() =>
      expect(confirmSpy).toHaveBeenCalledWith({
        variables: {
          channel: "EMAIL",
          value: "ama@example.com",
          code: "123456",
        },
      })
    );
    expect(onVerified).toHaveBeenCalledWith(
      expect.objectContaining({ email: "ama@example.com" })
    );
  });

  it("shows the server's message and keeps the account unchanged on a wrong code", async () => {
    const onVerified = vi.fn();
    requestSpy.mockResolvedValue({
      data: { requestContactChange: { success: true, message: "Code sent." } },
    });
    confirmSpy.mockRejectedValue(new Error("Invalid code."));

    render(
      <VerifiedContactField
        channel="EMAIL"
        current={null}
        label="Email"
        onVerified={onVerified}
      />
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ama@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send code/i }));
    await screen.findByLabelText(/enter the code/i);
    fireEvent.change(screen.getByLabelText(/enter the code/i), {
      target: { value: "000000" },
    });
    fireEvent.click(screen.getByRole("button", { name: /verify/i }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Invalid code.")
    );
    expect(onVerified).not.toHaveBeenCalled();
  });
});
