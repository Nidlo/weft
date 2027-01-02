import { describe, it, expect } from "vitest";

import type { GqlOrderActivityEntry } from "@/types/graphql";
import { describeActivity } from "./order-activity";

function entry(
  kind: string,
  overrides: Partial<GqlOrderActivityEntry> = {}
): GqlOrderActivityEntry {
  return {
    id: "a1",
    kind,
    actorName: "Kente",
    createdAt: "2026-12-30T10:00:00Z",
    subject: null,
    before: null,
    after: null,
    note: null,
    hidden: false,
    ...overrides,
  };
}

describe("describeActivity", () => {
  it("shows edits with before and after", () => {
    expect(
      describeActivity(
        entry("blueprint_edited", {
          subject: "Garment type",
          before: "Kaba",
          after: "Gown",
        })
      )
    ).toBe("Garment type changed: Kaba → Gown");
    expect(
      describeActivity(
        entry("price_changed", { before: "30000", after: "35000" })
      )
    ).toBe("Price changed: GHS 300.00 → GHS 350.00");
    expect(
      describeActivity(
        entry("budget_changed", { before: ", ", after: "20000, 40000" })
      )
    ).toBe("Budget changed: none → GHS 200.00 - GHS 400.00");
  });

  it("leaves out amounts and names the viewer may not see", () => {
    expect(describeActivity(entry("price_changed", { hidden: true }))).toBe(
      "Price changed"
    );
    expect(describeActivity(entry("item_added", { hidden: true }))).toBe(
      "Added an item to the cost book"
    );
  });

  it("describes stages, people and the cost book", () => {
    expect(
      describeActivity(
        entry("stage_moved", { before: "Cutting", after: "Sewing" })
      )
    ).toBe("Stage changed: Cutting → Sewing");
    expect(
      describeActivity(
        entry("handed_off", { subject: "Ama", before: "Sewing" })
      )
    ).toBe("Sewing handed to Ama");
    expect(
      describeActivity(entry("item_added", { subject: "Lace", after: "12000" }))
    ).toBe("Added Lace to the cost book: GHS 120.00");
    expect(
      describeActivity(
        entry("item_purchased", { subject: "Lace", after: "true" })
      )
    ).toBe("Marked Lace as bought");
    expect(describeActivity(entry("call_logged"))).toBe("Logged a call");
  });
});
