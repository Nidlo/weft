import { describe, it, expect } from "vitest";

import { buildPaymentLinkShare } from "./payment-link-share";

describe("buildPaymentLinkShare", () => {
  it("composes title from designer name + total when the link is active", () => {
    const share = buildPaymentLinkShare({
      label: "Deposit",
      totalChargedPesewas: 20_300,
      designerDisplayName: "Adwoa Studio",
      status: "active",
    });
    expect(share.title).toBe("Pay GHS 203 to Adwoa Studio on Nidlo");
    expect(share.description).toContain("Deposit");
    expect(share.description).toContain("Adwoa Studio");
  });

  it("falls back to 'your designer' when display name is null", () => {
    const share = buildPaymentLinkShare({
      label: "Final balance",
      totalChargedPesewas: 50_000,
      designerDisplayName: null,
      status: "active",
    });
    expect(share.title).toBe("Pay GHS 500 to your designer on Nidlo");
    expect(share.description).toContain("your designer");
  });

  it("returns a neutral default when the link could not be loaded", () => {
    const share = buildPaymentLinkShare(null);
    expect(share.title).toBe("Pay your designer on Nidlo");
    expect(share.description).not.toContain("undefined");
  });

  it("surfaces a 'already paid' message when the link is used", () => {
    const share = buildPaymentLinkShare({
      label: "Deposit",
      totalChargedPesewas: 20_000,
      designerDisplayName: "Adwoa Studio",
      status: "used",
    });
    expect(share.title.toLowerCase()).toContain("already been paid");
    expect(share.title).not.toContain("GHS");
  });

  it("surfaces a 'revoked' message when the link is revoked", () => {
    const share = buildPaymentLinkShare({
      label: "Deposit",
      totalChargedPesewas: 20_000,
      designerDisplayName: "Adwoa Studio",
      status: "revoked",
    });
    expect(share.title.toLowerCase()).toContain("revoked");
    expect(share.title).not.toContain("GHS");
  });
});
