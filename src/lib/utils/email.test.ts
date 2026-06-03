import { describe, it, expect } from "vitest";

import { maskEmail } from "./email";

describe("maskEmail", () => {
  it("masks the local part beyond the first character", () => {
    expect(maskEmail("ama@example.com")).toBe("a***@example.com");
    expect(maskEmail("kwame.mensah@example.com")).toBe("k***@example.com");
  });

  it("returns the original when the local part is already a single char", () => {
    expect(maskEmail("x@y.z")).toBe("x@y.z");
  });

  it("returns empty for empty input", () => {
    expect(maskEmail("")).toBe("");
  });

  it("returns the original for malformed input (no @)", () => {
    expect(maskEmail("not-an-email")).toBe("not-an-email");
  });
});
