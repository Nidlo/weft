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

  it("shows the order's own stages with the current one ringed", () => {
    const { container } = render(
      <OrderProgressBar
        currentStatus="finishing"
        currentStepId="s4"
        steps={[
          { id: "s1", name: "Fabric" },
          { id: "s2", name: "Cut" },
          { id: "s3", name: "Sew" },
          { id: "s4", name: "Bead" },
          { id: "s5", name: "Press" },
          { id: "s6", name: "Ready" },
        ]}
      />
    );

    const current = container.querySelector('[aria-current="step"]');
    expect(current?.parentElement).toHaveTextContent("Bead");
    expect(container.querySelectorAll('[data-state="complete"]')).toHaveLength(
      4
    );
    expect(screen.getByText("Press")).toBeInTheDocument();
    expect(screen.queryByText("Finishing")).toBeNull();
  });

  it("shows stages production started past as skipped, never done", () => {
    const { container } = render(
      <OrderProgressBar
        currentStatus="sewing"
        skipped={["fabric_ready", "cutting"]}
      />
    );

    expect(container.querySelectorAll('[data-state="skipped"]')).toHaveLength(
      2
    );
    expect(container.querySelectorAll('[data-state="complete"]')).toHaveLength(
      1
    );
    expect(screen.getAllByText("Skipped")).toHaveLength(2);
  });
});
