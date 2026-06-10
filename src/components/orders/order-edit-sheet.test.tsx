import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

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
  it("renders an editable Agreed price input + editable budget range for the designer post-confirmation", () => {
    render(
      <OrderEditSheet
        order={fixture({ confirmedPrice: 200_000 })}
        isDesigner
        onSuccess={() => undefined}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /edit/i }));

    expect(screen.queryByTestId("budget-locked-explainer")).toBeNull();
    expect(screen.getByLabelText(/Agreed price/i)).toHaveValue(2000);
    expect(screen.getByText(/Budget Range/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Min e\.g\./i)).toBeInTheDocument();
  });

  it("sends confirmedPrice in pesewas when the designer saves a new amount", async () => {
    updateOrderSpy.mockResolvedValue({ id: "o-1" });
    render(
      <OrderEditSheet
        order={fixture({ confirmedPrice: 200_000 })}
        isDesigner
        onSuccess={() => undefined}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /edit/i }));

    fireEvent.change(screen.getByLabelText(/Agreed price/i), {
      target: { value: "2500" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => expect(updateOrderSpy).toHaveBeenCalledTimes(1));
    expect(updateOrderSpy.mock.calls[0][0]).toMatchObject({
      orderId: "o-1",
      confirmedPrice: 250_000,
    });
  });

  it("leaves confirmedPrice untouched when the designer doesn't change it", async () => {
    updateOrderSpy.mockResolvedValue({ id: "o-1" });
    render(
      <OrderEditSheet
        order={fixture({ confirmedPrice: 200_000 })}
        isDesigner
        onSuccess={() => undefined}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /edit/i }));

    fireEvent.change(screen.getByLabelText(/Agreed price/i), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => expect(updateOrderSpy).toHaveBeenCalledTimes(1));
    expect(updateOrderSpy.mock.calls[0][0].confirmedPrice).toBeUndefined();
  });
});
