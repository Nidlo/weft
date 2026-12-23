import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const resolveSpy = vi.fn();

vi.mock("@/lib/hooks/use-earnings", () => ({
  usePayoutAccounts: () => ({ accounts: [], loading: false, refetch: vi.fn() }),
  useResolveMomoAccount: () => ({ resolve: resolveSpy, loading: false }),
  useAddPayoutAccount: () => ({ addAccount: vi.fn(), loading: false }),
  useSetPrimaryPayoutAccount: () => ({ setPrimary: vi.fn(), loading: false }),
  useRemovePayoutAccount: () => ({ removeAccount: vi.fn(), loading: false }),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { PayoutAccountManager } from "./payout-account-manager";

beforeEach(() => {
  resolveSpy.mockReset();
});

function openAddForm() {
  render(<PayoutAccountManager />);
  fireEvent.click(screen.getByRole("button", { name: /add momo account/i }));
  return screen.getByLabelText(/phone number/i);
}

describe("PayoutAccountManager", () => {
  it("shows the field error when the number cannot be resolved", async () => {
    resolveSpy.mockRejectedValue(new Error("not found"));
    const input = openAddForm();

    fireEvent.change(input, { target: { value: "0241234567" } });
    fireEvent.click(screen.getByRole("button", { name: /look up account/i }));

    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByText(/could not resolve account/i)).toBeInTheDocument();
  });

  it("clears the field error once the number is edited", async () => {
    resolveSpy.mockRejectedValue(new Error("not found"));
    const input = openAddForm();

    fireEvent.change(input, { target: { value: "0241234567" } });
    fireEvent.click(screen.getByRole("button", { name: /look up account/i }));
    await screen.findByText(/could not resolve account/i);

    fireEvent.change(input, { target: { value: "0241234568" } });
    expect(
      screen.queryByText(/could not resolve account/i)
    ).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });
});
