import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { HeroPattern } from "./hero-pattern";

describe("HeroPattern", () => {
  it("renders a decorative grid hidden from screen readers with no text", () => {
    render(<HeroPattern />);
    const pattern = screen.getByTestId("hero-pattern");

    expect(pattern).toHaveAttribute("aria-hidden", "true");
    expect(pattern.textContent).toBe("");
    expect(pattern.children).toHaveLength(20);
  });

  it("renders a single short strip when compact", () => {
    render(<HeroPattern compact />);
    const pattern = screen.getByTestId("hero-pattern");

    expect(pattern.children).toHaveLength(7);
    expect(pattern.className).toContain("grid-cols-7");
  });
});
