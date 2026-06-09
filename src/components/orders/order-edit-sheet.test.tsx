import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import type { GqlOrderDetail } from "@/types/graphql";

const updateOrderSpy = vi.fn();

vi.mock("@/lib/hooks/use-blueprint-options", () => ({
  useBlueprintOptions: () => ({
    options: { garmentTypes: [], fabricTypes: [], additionalDetails: [] },
    loading: false,
  }),
}));

vi.mock("@/lib/hooks/use-orders", () => ({
  useUpdateOrder: () => ({
    updateOrder: (...args: unknown[]) => updateOrderSpy(...args),
    loading: false,
  }),
}));

// Heavy sub-components aren't relevant to the explainer assertion -
// stub them so the sheet body renders without requiring their data.
vi.mock("./garment-type-combobox", () => ({
  GarmentTypeCombobox: () => <div data-testid="garment-type" />,
}));
vi.mock("./fabric-type-combobox", () => ({
  FabricTypeCombobox: () => <div data-testid="fabric-type" />,
}));
vi.mock("./additional-details-combobox", () => ({
  AdditionalDetailsCombobox: () => <div data-testid="additional-details" />,
}));
vi.mock("./reference-image-upload", () => ({
  ReferenceImageUpload: () => <div data-testid="ref-images" />,
}));
vi.mock("./measurement-selector", () => ({
  MeasurementSelector: () => <div data-testid="measurement-selector" />,
}));
vi.mock("./voice-input", () => ({
  VoiceInput: () => null,
}));

import { OrderEditSheet } from "./order-edit-sheet";

function fixture(overrides: Partial<GqlOrderDetail> = {}): GqlOrderDetail {
  return {
    id: "o-1",
    status: "cutting",
    clientId: "c-1",
    designerId: "d-1",
    clientName: null,
    clientPhone: null,
    clientDisplayName: null,
    budgetMin: 100_000,
    budgetMax: 300_000,
    confirmedPrice: null,
    counterPrice: null,
    counterMessage: null,
    counterPriceBy: null,
    counterPriceAt: null,
    deadline: "2026-07-01T00:00:00Z",
    deadlineStart: null,
    notes: null,
    blueprint: {
      garment_type: "kaba_and_slit",
      fabric_types: [],
      additional_details: [],
      description: "",
      reference_images: [],
      reference_image_public_ids: [],
    },
    designer: { id: "d-1", fullName: "Adwoa Studio" },
    client: { id: "c-1", fullName: "Kofi" },
    measurement: null,
    isRush: false,
    isInternal: false,
    hasLinkedClient: true,
    conversation: null,
    updates: [],
    materials: [],
    review: null,
    deliveredAt: null,
    createdAt: "2026-05-22T00:00:00Z",
    payments: [],
    payouts: [],
    externalPayments: [],
    paymentSummary: null,
    ...overrides,
  } as unknown as GqlOrderDetail;
}

beforeEach(() => {
  updateOrderSpy.mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("<OrderEditSheet />", () => {
  it("shows the budget-locked explainer pointing at Update price when a confirmed price exists", () => {
    const order = fixture({ confirmedPrice: 200_000 });
    render(
      <OrderEditSheet order={order} isDesigner onSuccess={() => undefined} />
    );

    fireEvent.click(screen.getByRole("button", { name: /edit/i }));

    const explainer = screen.getByTestId("budget-locked-explainer");
    expect(explainer).toBeInTheDocument();
    expect(explainer.textContent).toMatch(/Update price/);
    expect(explainer.textContent).toMatch(/notification/i);
  });

  it("renders the editable budget inputs before any price is confirmed", () => {
    const order = fixture({ confirmedPrice: null });
    render(
      <OrderEditSheet order={order} isDesigner onSuccess={() => undefined} />
    );

    fireEvent.click(screen.getByRole("button", { name: /edit/i }));

    expect(screen.queryByTestId("budget-locked-explainer")).toBeNull();
    expect(screen.getByText(/Budget Range/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Min e\.g\./i)).toBeInTheDocument();
  });
});
