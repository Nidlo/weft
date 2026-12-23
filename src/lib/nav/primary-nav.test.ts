import { describe, it, expect } from "vitest";

import {
  clientNavItems,
  designerNavItems,
  navItemsForUser,
} from "./primary-nav";

describe("primary-nav items", () => {
  it("exposes Drafts on both client and designer surfaces", () => {
    expect(clientNavItems.some((i) => i.href === "/drafts")).toBe(true);
    expect(designerNavItems.some((i) => i.href === "/drafts")).toBe(true);
  });

  it("routes designers to /dashboard as their home", () => {
    expect(designerNavItems[0]?.href).toBe("/dashboard");
    expect(clientNavItems[0]?.href).toBe("/");
  });

  it("only exposes /search to clients (designers don't see a Search tab)", () => {
    expect(clientNavItems.some((i) => i.href === "/search")).toBe(true);
    expect(designerNavItems.some((i) => i.href === "/search")).toBe(false);
  });

  it("each item has a unique href", () => {
    for (const items of [clientNavItems, designerNavItems]) {
      const hrefs = items.map((i) => i.href);
      expect(new Set(hrefs).size).toBe(hrefs.length);
    }
  });

  it("navItemsForUser returns designer items only when the user acts as a designer", () => {
    expect(navItemsForUser({ isDesigner: true })).toBe(designerNavItems);
    expect(navItemsForUser({ isDesigner: false })).toBe(clientNavItems);
    expect(navItemsForUser(undefined)).toBe(clientNavItems);
    expect(navItemsForUser({ isDesigner: true, activeContext: "client" })).toBe(
      clientNavItems
    );
    expect(
      navItemsForUser({ isDesigner: true, activeContext: "organization:a1" })
    ).toBe(designerNavItems);
  });
});
