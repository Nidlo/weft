import { describe, it, expect } from "vitest";
import { actsAsDesigner, activeAtelierId } from "./context";

describe("actsAsDesigner", () => {
  it("is true for a designer unless they act as a client", () => {
    expect(actsAsDesigner({ isDesigner: true })).toBe(true);
    expect(
      actsAsDesigner({ isDesigner: true, activeContext: "designer" })
    ).toBe(true);
    expect(actsAsDesigner({ isDesigner: true, activeContext: "client" })).toBe(
      false
    );
    expect(
      actsAsDesigner({ isDesigner: false, activeContext: "designer" })
    ).toBe(false);
    expect(actsAsDesigner(null)).toBe(false);
  });
});

describe("activeAtelierId", () => {
  it("reads the atelier id from an atelier context only", () => {
    expect(activeAtelierId({ activeContext: "organization:a1" })).toBe("a1");
    expect(activeAtelierId({ activeContext: "client" })).toBeNull();
    expect(activeAtelierId(undefined)).toBeNull();
  });
});
