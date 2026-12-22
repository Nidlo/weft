import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { PaymentMethodSelector } from "./payment-method-selector";

function radio(name: RegExp) {
  return screen.getByRole("radio", { name });
}

describe("PaymentMethodSelector", () => {
  it("checks the picked method and asks for the MoMo number", () => {
    render(<PaymentMethodSelector onSelect={vi.fn()} />);

    expect(
      screen.getByRole("radiogroup", { name: /payment method/i })
    ).toBeInTheDocument();
    fireEvent.click(radio(/mtn/i));

    expect(radio(/mtn/i)).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText(/mobile money number/i)).toBeInTheDocument();
  });

  it("moves the choice with the arrow keys", () => {
    render(<PaymentMethodSelector onSelect={vi.fn()} />);
    const mtn = radio(/mtn/i);

    fireEvent.click(mtn);
    fireEvent.keyDown(mtn, { key: "ArrowDown" });

    expect(mtn).toHaveAttribute("aria-checked", "false");
    const checked = screen
      .getAllByRole("radio")
      .filter((r) => r.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(1);
    expect(checked[0]).toHaveFocus();
    expect(checked[0]).toHaveAttribute("tabindex", "0");
  });

  it("enables Continue once the MoMo number has 10 digits", () => {
    const onSelect = vi.fn();
    render(<PaymentMethodSelector onSelect={onSelect} />);

    fireEvent.click(radio(/mtn/i));
    const cta = screen.getByRole("button", { name: /continue to pay/i });
    expect(cta).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/mobile money number/i), {
      target: { value: "0241234567" },
    });
    expect(cta).toBeEnabled();
    fireEvent.click(cta);

    expect(onSelect).toHaveBeenCalledWith("momo_mtn", "0241234567");
  });

  it("hides the MoMo number for card payments", () => {
    const onSelect = vi.fn();
    render(<PaymentMethodSelector onSelect={onSelect} />);

    fireEvent.click(radio(/card/i));

    expect(screen.queryByLabelText(/mobile money number/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /continue to pay/i }));
    expect(onSelect).toHaveBeenCalledWith("card", undefined);
  });
});
