import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";

import { MY_WORK } from "@/lib/graphql/queries/order";
import { MyWorkSection } from "./my-work-section";

vi.mock("@/lib/features", () => ({ useFeature: () => true }));

const WORK = {
  request: { query: MY_WORK },
  result: {
    data: {
      myWork: [
        {
          __typename: "OrderAssignment",
          id: "as-1",
          assigneeId: "u-ama",
          assigneeName: "Ama",
          assignedByName: "Efua",
          instructions: "Cut and sew the skirt",
          createdAt: "2026-12-20T10:00:00Z",
          releasedAt: null,
          external: true,
          order: {
            __typename: "OrderType",
            id: "o1",
            status: "cutting",
            blueprint: { garment_type: "kaba_and_slit" },
            deadline: "2027-01-10T00:00:00Z",
          },
        },
      ],
    },
  },
};

describe("MyWorkSection", () => {
  it("lists the orders given to the viewer with their instructions", async () => {
    render(
      <MockedProvider mocks={[WORK]}>
        <MyWorkSection />
      </MockedProvider>
    );

    expect(
      await screen.findByText("Cut and sew the skirt")
    ).toBeInTheDocument();
    expect(screen.getByText("kaba and slit")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/orders/o1");
  });

  it("renders nothing when the viewer has no work", async () => {
    const none = {
      request: { query: MY_WORK },
      result: { data: { myWork: [] } },
    };
    const { container } = render(
      <MockedProvider mocks={[none]}>
        <MyWorkSection />
      </MockedProvider>
    );
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
