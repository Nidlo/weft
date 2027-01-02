import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";

import { MY_MEASUREMENTS } from "@/lib/graphql/queries/measurement";
import { useBlueprintStore } from "@/lib/stores/blueprint";
import type { GqlOrderDetail } from "@/types/graphql";

const pushSpy = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushSpy }) }));

import { OrderAgainButton } from "./order-again-button";

const ORDER = {
  atelierId: null,
  budgetMin: 20000,
  confirmedPrice: 45000,
  deadline: "2026-11-01",
  notes: "Old note",
  blueprint: {
    garment_type: "kaba",
    occasion: "wedding",
    design_details: { neckline: "v_neck" },
    reference_images: ["https://ik/ref.jpg"],
    reference_image_public_ids: ["file-1"],
    fabric_type: "lace",
  },
  designer: {
    id: "u-ama",
    fullName: "Ama Owusu",
    designerProfile: {
      displayName: "Ama Studio",
      slug: "ama",
      isAcceptingOrders: true,
    },
  },
} as unknown as GqlOrderDetail;

const measurement = (id: string, isDefault: boolean, updatedAt: string) => ({
  id,
  label: id,
  dataMm: {},
  aiBaselineMm: null,
  manualOverridesMm: {},
  landmarksNormalized: null,
  photoUrl: null,
  confirmedAt: null,
  source: "manual",
  isDefault,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt,
});

const OLD_DEFAULT = measurement("m-old", true, "2026-02-01T00:00:00Z");
const LATEST = measurement("m-new", false, "2026-12-01T00:00:00Z");

const measurements = (myMeasurements: object[]) => ({
  request: { query: MY_MEASUREMENTS },
  result: { data: { myMeasurements } },
});

function renderButton(mocks: object[], order: GqlOrderDetail = ORDER) {
  return render(
    <MockedProvider mocks={mocks as never}>
      <OrderAgainButton order={order} />
    </MockedProvider>
  );
}

const tap = () =>
  userEvent.click(screen.getByRole("button", { name: "Order again" }));

beforeEach(() => {
  pushSpy.mockReset();
  useBlueprintStore.getState().reset();
});

describe("OrderAgainButton", () => {
  it("fills the form from the order and opens it on the budget", async () => {
    renderButton([measurements([OLD_DEFAULT, LATEST])]);

    await tap();

    await waitFor(() =>
      expect(pushSpy).toHaveBeenCalledWith("/blueprint?designer=ama")
    );
    expect(useBlueprintStore.getState()).toMatchObject({
      step: 5,
      designerId: "u-ama",
      designerSlug: "ama",
      garmentType: "kaba",
      occasion: "wedding",
      designDetails: { neckline: "v_neck" },
      fabricType: "lace",
      measurementId: "m-new",
      measurementSource: "saved_profile",
    });
  });

  it("leaves price, deadline and notes empty", async () => {
    renderButton([measurements([LATEST])]);

    await tap();

    await waitFor(() => expect(pushSpy).toHaveBeenCalled());
    expect(useBlueprintStore.getState()).toMatchObject({
      budgetMin: "",
      budgetMax: "",
      deadline: "",
      notes: "",
    });
  });

  it("keeps the pictures without the past order's file ids", async () => {
    renderButton([measurements([LATEST])]);

    await tap();

    await waitFor(() => expect(pushSpy).toHaveBeenCalled());
    expect(useBlueprintStore.getState().referenceImages).toEqual([
      { url: "https://ik/ref.jpg", publicId: "", name: "" },
    ]);
  });

  it("orders from the same atelier", async () => {
    renderButton([measurements([LATEST])], { ...ORDER, atelierId: "a1" });

    await tap();

    await waitFor(() =>
      expect(pushSpy).toHaveBeenCalledWith("/blueprint?designer=ama&atelier=a1")
    );
  });

  it.each([
    ["none are saved", measurements([])],
    [
      "they fail to load",
      { request: { query: MY_MEASUREMENTS }, error: new Error("offline") },
    ],
  ])("opens on the measurements when %s", async (_, mock) => {
    renderButton([mock]);

    await tap();

    await waitFor(() => expect(pushSpy).toHaveBeenCalled());
    expect(useBlueprintStore.getState()).toMatchObject({
      step: 4,
      measurementId: "",
    });
  });

  it("asks before replacing an unfinished blueprint", async () => {
    useBlueprintStore.setState({ garmentType: "agbada", budgetMin: "900" });
    renderButton([measurements([LATEST])]);

    await tap();
    await userEvent.click(
      screen.getByRole("button", { name: "Keep my blueprint" })
    );

    expect(pushSpy).not.toHaveBeenCalled();
    expect(useBlueprintStore.getState().garmentType).toBe("agbada");

    await tap();
    await userEvent.click(screen.getByRole("button", { name: "Replace it" }));

    await waitFor(() => expect(pushSpy).toHaveBeenCalled());
    expect(useBlueprintStore.getState()).toMatchObject({
      garmentType: "kaba",
      budgetMin: "",
    });
  });

  it("says when the designer is not taking orders", () => {
    renderButton([], {
      ...ORDER,
      designer: {
        ...ORDER.designer,
        designerProfile: {
          ...ORDER.designer.designerProfile!,
          isAcceptingOrders: false,
        },
      },
    });

    expect(
      screen.getByText("Ama Studio isn't taking new orders right now.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says when a designer on vacation is back", () => {
    renderButton([], {
      ...ORDER,
      designer: {
        ...ORDER.designer,
        designerProfile: {
          ...ORDER.designer.designerProfile!,
          backOn: "2027-01-12",
        },
      },
    });

    expect(
      screen.getByText("Ama Studio is away. Back on 12 Jan.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
