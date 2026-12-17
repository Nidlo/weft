import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Pencil } from "lucide-react";

import { MenuItem } from "./menu-item";

describe("MenuItem", () => {
  it("renders a link with label and description when given href", () => {
    render(
      <MenuItem
        href="/profile/edit"
        icon={Pencil}
        label="Edit profile"
        description="Name, contact, location, shop"
      />
    );
    const link = screen.getByRole("link", { name: /edit profile/i });
    expect(link).toHaveAttribute("href", "/profile/edit");
    expect(screen.getByText("Name, contact, location, shop")).toBeVisible();
  });

  it("renders a button and calls onClick without href", () => {
    const onClick = vi.fn();
    render(<MenuItem label="Show me around" onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Show me around" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("calls onClick when the link is followed", () => {
    const onClick = vi.fn();
    render(<MenuItem href="/settings" label="Settings" onClick={onClick} />);
    fireEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("marks the active row as the current page and fills it", () => {
    render(<MenuItem href="/settings" label="Settings" active />);
    const link = screen.getByRole("link", { name: "Settings" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link.className).toContain("bg-primary");
  });

  it("blocks clicks when disabled, even with href", () => {
    const onClick = vi.fn();
    render(
      <MenuItem href="/settings" label="Settings" disabled onClick={onClick} />
    );
    const row = screen.getByRole("button", { name: "Settings" });
    expect(row).toBeDisabled();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.click(row);
    expect(onClick).not.toHaveBeenCalled();
  });
});
