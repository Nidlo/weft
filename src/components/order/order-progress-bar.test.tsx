import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { OrderProgressBar } from "./order-progress-bar";

describe("OrderProgressBar", () => {
  it("fills the stages before the current one and rings the current step", () => {
    const { container } = render(<OrderProgressBar currentStatus="sewing" />);

    expect(container.querySelectorAll('[data-state="complete"]')).toHaveLength(
      3
    );
    const current = container.querySelector('[aria-current="step"]');
    expect(current).toHaveAttribute("data-state", "current");
    expect(current?.parentElement).toHaveTextContent("Sewing");
    expect(container.querySelectorAll('[data-state="upcoming"]')).toHaveLength(
      3
    );
  });

  it("renders nothing outside the production stages", () => {
    const { container } = render(<OrderProgressBar currentStatus="pending" />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText("Sewing")).toBeNull();
  });
});
