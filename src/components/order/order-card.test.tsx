import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { OrderCard } from "./order-card";

type CardOrder = Parameters<typeof OrderCard>[0]["order"];

function makeOrder(overrides: Partial<CardOrder> = {}): CardOrder {
  return {
    id: "o-1",
    status: "sewing",
    blueprint: { garment_type: "kaba_and_slit" },
    budgetMax: 80000,
    confirmedPrice: null,
    counterPrice: null,
    deadline: "2027-02-01",
    isRush: false,
    isInternal: false,
    paymentSummary: null,
    designer: { id: "u-2", fullName: "Kojo Atelier" },
    ...overrides,
  } as unknown as CardOrder;
}

describe("OrderCard", () => {
  it("links to the order and tags a production stage as info", () => {
    render(<OrderCard order={makeOrder()} viewAs="client" />);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/orders/o-1");
    expect(screen.getByText("Sewing")).toHaveAttribute("data-variant", "info");
    expect(screen.getByText("Kojo Atelier")).toBeInTheDocument();
  });

  it("tags a pending order as neutral", () => {
    render(
      <OrderCard order={makeOrder({ status: "pending" })} viewAs="client" />
    );

    expect(screen.getByText("Pending")).toHaveAttribute(
      "data-variant",
      "neutral"
    );
  });

  it("marks internal and rush orders", () => {
    render(
      <OrderCard
        order={makeOrder({ isInternal: true, isRush: true, clientName: "Ama" })}
        viewAs="designer"
      />
    );

    expect(screen.getByText("Internal")).toBeInTheDocument();
    expect(
      screen.getByText("Rush").closest("[data-slot=badge]")
    ).toHaveAttribute("data-variant", "warning");
  });
});
