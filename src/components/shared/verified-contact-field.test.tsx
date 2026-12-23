import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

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

function renderEmailField(onVerified = vi.fn()) {
  return render(
    <VerifiedContactField
      channel="EMAIL"
      current={null}
      label="Email"
      onVerified={onVerified}
    />
  );
}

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

  it("shows the server's message under the code input and keeps the account unchanged on a wrong code", async () => {
    const onVerified = vi.fn();
    requestSpy.mockResolvedValue({
      data: { requestContactChange: { success: true, message: "Code sent." } },
    });
    confirmSpy.mockRejectedValue(
      new CombinedGraphQLErrors({ errors: [{ message: "Invalid code." }] })
    );

    renderEmailField(onVerified);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ama@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send code/i }));
    const codeInput = await screen.findByLabelText(/enter the code/i);
    fireEvent.change(codeInput, { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: /verify/i }));

    expect(await screen.findByText("Invalid code.")).toBeInTheDocument();
    expect(codeInput).toHaveAttribute("aria-invalid", "true");
    expect(codeInput).toHaveFocus();
    expect(toastError).not.toHaveBeenCalled();
    expect(onVerified).not.toHaveBeenCalled();
  });

  it("flags an invalid email without sending a code, and clears it on typing", () => {
    renderEmailField();
    const input = screen.getByLabelText("Email");

    fireEvent.change(input, { target: { value: "ama@" } });
    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveFocus();
    expect(requestSpy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "ama@example.com" } });
    expect(screen.queryByText("Enter a valid email")).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("shows a friendly message when sending the code fails on the network", async () => {
    requestSpy.mockRejectedValue(new TypeError("fetch failed"));

    renderEmailField();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ama@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send code/i }));

    expect(
      await screen.findByText("Couldn't send a code. Try again.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/fetch failed/)).not.toBeInTheDocument();
  });

  it("marks the contact already on the account as verified", () => {
    render(
      <VerifiedContactField
        channel="PHONE"
        current="+233241234567"
        label="Phone number"
        onVerified={vi.fn()}
      />
    );
    const row = screen.getByText("+233241234567");
    expect(row).toHaveTextContent("Verified");
    expect(row.querySelector("svg")).toHaveClass("text-status-success");
  });
});
