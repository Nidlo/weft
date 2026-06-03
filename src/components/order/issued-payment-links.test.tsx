import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const revokePaymentLinkSpy = vi.fn();
const useRevokePaymentLinkSpy = vi.fn(() => ({
  revokePaymentLink: revokePaymentLinkSpy,
  loading: false,
  error: undefined,
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useRevokePaymentLink: () => useRevokePaymentLinkSpy(),
}));

import { IssuedPaymentLinks } from "./issued-payment-links";
import type { GqlPaymentLink } from "@/types/graphql";

function link(overrides: Partial<GqlPaymentLink> = {}): GqlPaymentLink {
  return {
    id: "link-1",
    orderId: "order-1",
    scheduleItemId: null,
    label: "Deposit",
    amountPesewas: 50_000,
    surchargeAmountPesewas: 0,
    totalChargedPesewas: 50_000,
    designerDisplayName: null,
    token: "tok-deposit-1",
    status: "active",
    statusLabel: "Active",
    usedAt: null,
    createdAt: "2026-05-22T10:00:00Z",
    paymentId: null,
    ...overrides,
  };
}

beforeEach(() => {
  revokePaymentLinkSpy.mockReset();
  useRevokePaymentLinkSpy.mockClear();
  // jsdom doesn't ship a working clipboard API by default.
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});

describe("<IssuedPaymentLinks />", () => {
  it("renders nothing when there are no links", () => {
    const { container } = render(
      <IssuedPaymentLinks orderId="order-1" links={[]} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders an active link with copy + revoke controls", () => {
    render(
      <IssuedPaymentLinks
        orderId="order-1"
        links={[link({ status: "active" })]}
      />
    );
    expect(
      screen.getByRole("button", { name: /copy payment link/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /revoke this payment link/i })
    ).toBeInTheDocument();
  });

  it("exposes WhatsApp + SMS share deep-links for active rows", () => {
    render(
      <IssuedPaymentLinks
        orderId="order-1"
        links={[link({ status: "active", token: "tok-deep" })]}
      />
    );

    const whatsapp = screen.getByRole("link", {
      name: /share payment link on whatsapp/i,
    });
    expect(whatsapp).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/?text=")
    );
    expect(decodeURIComponent(whatsapp.getAttribute("href") ?? "")).toContain(
      "/pay/tok-deep"
    );

    const sms = screen.getByRole("link", {
      name: /share payment link via sms/i,
    });
    expect(sms).toHaveAttribute("href", expect.stringContaining("sms:?body="));
    expect(decodeURIComponent(sms.getAttribute("href") ?? "")).toContain(
      "/pay/tok-deep"
    );
  });

  it("does NOT show share deep-links for paid or revoked rows", () => {
    render(
      <IssuedPaymentLinks
        orderId="order-1"
        links={[
          link({ id: "l-used", status: "used", statusLabel: "Paid" }),
          link({ id: "l-rev", status: "revoked", statusLabel: "Revoked" }),
        ]}
      />
    );
    expect(
      screen.queryByRole("link", { name: /share payment link on whatsapp/i })
    ).toBeNull();
    expect(
      screen.queryByRole("link", { name: /share payment link via sms/i })
    ).toBeNull();
  });

  it("only shows the View affordance for a paid (used) link, no copy or revoke", () => {
    render(
      <IssuedPaymentLinks
        orderId="order-1"
        links={[link({ status: "used", statusLabel: "Paid" })]}
      />
    );
    expect(screen.queryByRole("button", { name: /copy/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /revoke/i })).toBeNull();
    expect(screen.getByText(/^view$/i)).toBeInTheDocument();
  });

  it("shows status + amount for a revoked link without action buttons", () => {
    render(
      <IssuedPaymentLinks
        orderId="order-1"
        links={[link({ status: "revoked", statusLabel: "Revoked" })]}
      />
    );
    expect(screen.getByText(/revoked/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /copy/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /revoke/i })).toBeNull();
  });

  it("calls revokePaymentLink after user confirms the prompt", () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    revokePaymentLinkSpy.mockResolvedValue({ id: "link-1", status: "revoked" });

    render(<IssuedPaymentLinks orderId="order-1" links={[link()]} />);

    fireEvent.click(
      screen.getByRole("button", { name: /revoke this payment link/i })
    );

    expect(revokePaymentLinkSpy).toHaveBeenCalledWith("link-1");
    confirmSpy.mockRestore();
  });

  it("skips the revoke call when the user dismisses the confirm prompt", () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);

    render(<IssuedPaymentLinks orderId="order-1" links={[link()]} />);

    fireEvent.click(
      screen.getByRole("button", { name: /revoke this payment link/i })
    );

    expect(revokePaymentLinkSpy).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
});
