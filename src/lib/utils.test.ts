import { describe, it, expect } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("keeps a text colour next to a design system type size", () => {
    expect(cn("text-p3 text-primary-foreground", "text-p1")).toBe(
      "text-primary-foreground text-p1"
    );
  });

  it("lets a later type size replace an earlier one", () => {
    expect(cn("text-p3", "text-h1")).toBe("text-h1");
  });

  it("still lets a later text colour replace an earlier one", () => {
    expect(cn("text-foreground", "text-primary")).toBe("text-primary");
  });
});
