import { describe, it, expect } from "vitest";
import { nextAfterOnboarding } from "./next-after-onboarding";

describe("nextAfterOnboarding", () => {
  it("opens the create-atelier step when signup asked for it", () => {
    expect(nextAfterOnboarding("?next=/ateliers/new")).toBe("/ateliers/new");
  });

  it("goes to the dashboard for anything else, so no outside link can be injected", () => {
    expect(nextAfterOnboarding("")).toBe("/dashboard");
    expect(nextAfterOnboarding("?next=https://evil.test")).toBe("/dashboard");
    expect(nextAfterOnboarding("?next=//evil.test")).toBe("/dashboard");
  });
});
