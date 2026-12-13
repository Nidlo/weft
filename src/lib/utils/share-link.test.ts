import { describe, it, expect } from "vitest";

import {
  buildSmsShareUrl,
  buildWhatsAppDirectUrl,
  buildWhatsAppShareUrl,
} from "./share-link";

describe("buildWhatsAppShareUrl", () => {
  it("builds a wa.me URL with the payUrl + amount label encoded", () => {
    const url = buildWhatsAppShareUrl(
      "https://nidlo.com/pay/abc123",
      "Deposit - GHS 500"
    );
    expect(url).toContain("https://wa.me/?text=");
    expect(decodeURIComponent(url)).toContain(
      "Deposit - GHS 500 via Nidlo: https://nidlo.com/pay/abc123"
    );
  });

  it("encodes reserved characters in the pay URL", () => {
    const url = buildWhatsAppShareUrl("https://nidlo.com/pay/abc 123", "Test");
    // Spaces become %20 (or +) under URL-encoding.
    expect(url).toMatch(/abc(%20|\+)123/);
  });
});

describe("buildSmsShareUrl", () => {
  it("builds an sms: URL with the message in the body param", () => {
    const url = buildSmsShareUrl(
      "https://nidlo.com/pay/abc123",
      "Final balance - GHS 1,000"
    );
    expect(url.startsWith("sms:?body=")).toBe(true);
    expect(decodeURIComponent(url)).toContain(
      "Final balance - GHS 1,000 via Nidlo: https://nidlo.com/pay/abc123"
    );
  });
});

describe("buildWhatsAppDirectUrl", () => {
  it("opens a chat with the number and the text encoded", () => {
    expect(
      buildWhatsAppDirectUrl("233241234567", "Hi Ama & co, NID-1? Yes")
    ).toBe(
      "https://wa.me/233241234567?text=Hi%20Ama%20%26%20co%2C%20NID-1%3F%20Yes"
    );
  });

  it("returns nothing for a malformed number", () => {
    expect(buildWhatsAppDirectUrl("+233241234567", "x")).toBe("");
    expect(buildWhatsAppDirectUrl("1234", "x")).toBe("");
  });
});
