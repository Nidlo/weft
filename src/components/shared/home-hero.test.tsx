import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

import { useAuthStore } from "@/lib/stores/auth";
import { HomeHero } from "./home-hero";

beforeEach(() => {
  // Hero CTA shows guest copy when unauthenticated + hydrated.
  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    _hasHydrated: true,
  });
});

describe("HomeHero", () => {
  it("renders the global headline (no Ghana-only framing)", () => {
    render(<HomeHero />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /clothes made the way you want them/i,
      })
    ).toBeInTheDocument();
  });

  it("shows the guest CTA when unauthenticated", () => {
    render(<HomeHero />);
    expect(
      screen.getByRole("link", { name: /get started/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /browse designers/i })
    ).toBeInTheDocument();
  });

  it("paints the headline without an opacity entrance and hides the shape art from screen readers", () => {
    render(<HomeHero />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.style.opacity).toBe("");
    expect(heading.closest("[style*='opacity']")).toBeNull();

    const patterns = screen.getAllByTestId("hero-pattern");
    expect(patterns.length).toBeGreaterThan(0);
    for (const pattern of patterns) {
      expect(pattern).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("does NOT mention 'Ghana' in marketing copy", () => {
    const { container } = render(<HomeHero />);
    expect(container.textContent ?? "").not.toMatch(/ghana/i);
  });
});
