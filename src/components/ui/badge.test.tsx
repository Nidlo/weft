import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { Badge } from "./badge";

describe("Badge", () => {
  it("renders the label with the default variant", () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText("New")).toHaveAttribute("data-variant", "default");
  });

  it.each([
    ["success", "bg-status-success-soft"],
    ["info", "bg-status-info-soft"],
    ["warning", "bg-status-warning-soft"],
    ["error", "bg-status-error-soft"],
    ["neutral", "bg-muted"],
  ] as const)("uses the %s status colours", (variant, expected) => {
    render(<Badge variant={variant}>Status</Badge>);
    expect(screen.getByText("Status").className).toContain(expected);
  });

  it("adds a border in the text colour when bordered", () => {
    render(
      <Badge variant="info" bordered>
        In progress
      </Badge>
    );
    expect(screen.getByText("In progress").className).toContain(
      "border-current/40"
    );
  });
});
