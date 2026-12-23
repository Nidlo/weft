import { describe, it, expect } from "vitest";
import {
  formatPaymentType,
  getPaymentMethodConfig,
  getPaymentStatusConfig,
  isMomoMethod,
} from "./payment";

describe("isMomoMethod", () => {
  it("recognises MoMo provider methods by prefix", () => {
    expect(isMomoMethod("momo_mtn")).toBe(true);
    expect(isMomoMethod("momo_vodafone")).toBe(true);
    expect(isMomoMethod("momo_airteltigo")).toBe(true);
  });

  it("rejects non-MoMo methods", () => {
    expect(isMomoMethod("card")).toBe(false);
    expect(isMomoMethod("")).toBe(false);
    expect(isMomoMethod("bank_transfer")).toBe(false);
  });
});

describe("formatPaymentType", () => {
  it("formats canonical payment types", () => {
    expect(formatPaymentType("deposit")).toBe("Deposit");
    expect(formatPaymentType("balance")).toBe("Balance");
    expect(formatPaymentType("refund")).toBe("Refund");
  });
});

describe("getPaymentMethodConfig", () => {
  it("returns the canonical config for MTN MoMo", () => {
    const cfg = getPaymentMethodConfig("momo_mtn");
    expect(cfg.label).toBe("MTN Mobile Money");
    expect(cfg.shortLabel).toBe("MTN MoMo");
    expect(cfg.isMomo).toBe(true);
    expect(cfg.provider).toBe("mtn");
  });

  it("returns the rebranded Telecel label", () => {
    const cfg = getPaymentMethodConfig("momo_vodafone");
    expect(cfg.label).toBe("Telecel Cash");
    expect(cfg.provider).toBe("telecel");
  });

  it("returns the AT Money config", () => {
    const cfg = getPaymentMethodConfig("momo_airteltigo");
    expect(cfg.label).toBe("AT Money");
    expect(cfg.provider).toBe("at");
  });

  it("returns card config without a MoMo provider", () => {
    const cfg = getPaymentMethodConfig("card");
    expect(cfg.label).toBe("Visa / Mastercard");
    expect(cfg.isMomo).toBe(false);
    expect(cfg.provider).toBeUndefined();
  });

  it("returns a safe fallback for unknown methods", () => {
    const cfg = getPaymentMethodConfig("crypto");
    expect(cfg.label).toBe("crypto");
    expect(cfg.isMomo).toBe(false);
    expect(cfg.icon).toBe("💰");
  });
});

describe("getPaymentStatusConfig", () => {
  it.each([
    ["pending", "Pending", "warning"],
    ["success", "Paid", "success"],
    ["failed", "Failed", "error"],
    ["refunded", "Refunded", "info"],
  ])("maps %s to the %s label and %s tone", (status, label, tone) => {
    const cfg = getPaymentStatusConfig(status);
    expect(cfg.label).toBe(label);
    expect(cfg.tone).toBe(tone);
  });

  it("falls back to the raw status and a neutral tone for unknown statuses", () => {
    const cfg = getPaymentStatusConfig("disputed");
    expect(cfg.label).toBe("disputed");
    expect(cfg.tone).toBe("neutral");
  });
});
