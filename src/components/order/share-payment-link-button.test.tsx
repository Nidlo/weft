import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const createPaymentLinkSpy = vi.fn();
const useCreatePaymentLinkSpy = vi.fn(() => ({
  createPaymentLink: createPaymentLinkSpy,
  loading: false,
  error: undefined,
}));

const usePayoutAccountsSpy = vi.fn(() => ({
  accounts: [] as Array<{
    id: string;
    userId: string;
    isPrimary: boolean;
    accountNumber: string;
    accountName: string;
    network: string;
    networkLabel: string;
    type: string;
    bankCode: string | null;
    isVerified: boolean;
    verifiedAt: string | null;
    createdAt: string;
  }>,
  loading: false,
  error: undefined,
  refetch: vi.fn(),
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useCreatePaymentLink: () => useCreatePaymentLinkSpy(),
}));

vi.mock("@/lib/hooks/use-earnings", () => ({
  usePayoutAccounts: () => usePayoutAccountsSpy(),
}));

import { SharePaymentLinkButton } from "./share-payment-link-button";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

beforeEach(() => {
  createPaymentLinkSpy.mockReset();
  useCreatePaymentLinkSpy.mockClear();
  usePayoutAccountsSpy.mockReset();
  usePayoutAccountsSpy.mockReturnValue({
    accounts: [],
    loading: false,
    error: undefined,
    refetch: vi.fn(),
  });
});

describe("<SharePaymentLinkButton />", () => {
  it("opens the wallet-required dialog when the designer has no primary wallet", async () => {
    render(<SharePaymentLinkButton orderId="o1" fullBalance />);

    fireEvent.click(
      screen.getByRole("button", { name: /share payment link/i })
    );

    expect(
      await screen.findByText(/add a payout wallet first/i)
    ).toBeInTheDocument();
    expect(createPaymentLinkSpy).not.toHaveBeenCalled();
  });

  it("points the Add wallet CTA at /earnings, not the removed /profile/payout-accounts route", async () => {
    render(<SharePaymentLinkButton orderId="o1" fullBalance />);

    fireEvent.click(
      screen.getByRole("button", { name: /share payment link/i })
    );
    const cta = await screen.findByRole("link", { name: /add wallet/i });

    expect(cta).toHaveAttribute("href", "/earnings");
  });

  it("creates a link when the designer has a primary wallet", async () => {
    usePayoutAccountsSpy.mockReturnValue({
      accounts: [
        {
          id: "w1",
          userId: "u1",
          isPrimary: true,
          accountNumber: "0241234567",
          accountName: "Test",
          network: "mtn",
          networkLabel: "MTN",
          type: "momo",
          bankCode: null,
          isVerified: true,
          verifiedAt: null,
          createdAt: "2026-05-22",
        },
      ],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });
    createPaymentLinkSpy.mockResolvedValue({
      id: "link-1",
      token: "abc123",
      amountPesewas: 50_000,
      label: "Deposit",
      status: "active",
    });

    render(
      <SharePaymentLinkButton
        orderId="o1"
        scheduleItemId="i1"
        label="Deposit"
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /share payment link/i })
    );

    await waitFor(() => {
      expect(createPaymentLinkSpy).toHaveBeenCalledWith({
        orderId: "o1",
        scheduleItemId: "i1",
        fullBalance: undefined,
        label: "Deposit",
      });
    });

    // Once the link is issued, share affordances appear next to the URL.
    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: /share payment link on whatsapp/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /share payment link via sms/i })
      ).toBeInTheDocument();
    });

    // Issued URL should be rendered.
    expect(screen.getByText(/abc123/)).toBeInTheDocument();
  });

  it("surfaces a server validation error when the mutation rejects", async () => {
    usePayoutAccountsSpy.mockReturnValue({
      accounts: [
        {
          id: "w1",
          userId: "u1",
          isPrimary: true,
          accountNumber: "0241234567",
          accountName: "Test",
          network: "mtn",
          networkLabel: "MTN",
          type: "momo",
          bankCode: null,
          isVerified: true,
          verifiedAt: null,
          createdAt: "2026-05-22",
        },
      ],
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });
    createPaymentLinkSpy.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [
          {
            message: "Validation failed",
            extensions: {
              validation: {
                fullBalance: ["Nothing outstanding on this order."],
              },
            },
          },
        ],
      })
    );

    render(<SharePaymentLinkButton orderId="o1" fullBalance />);

    fireEvent.click(
      screen.getByRole("button", { name: /share payment link/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/nothing outstanding/i)).toBeInTheDocument();
    });
  });
});
