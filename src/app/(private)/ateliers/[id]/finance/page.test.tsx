import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";
import type { MockLink } from "@apollo/client/testing";

import {
  ATELIER,
  ATELIER_FINANCE,
  ATELIER_FINANCE_ENTRIES,
} from "@/lib/graphql/queries/atelier";
import type { AtelierFinanceList } from "@/types/graphql";

const { featureOn } = vi.hoisted(() => ({ featureOn: { current: true } }));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true }),
}));
vi.mock("@/lib/features", () => ({ useFeature: () => featureOn.current }));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import AtelierFinancePage from "./page";

const JUNE = { from: "2026-06-01", to: "2026-06-30" };
const WEEK = { from: "2026-06-24", to: "2026-06-30" };

const atelierMock = (viewerPermissions: string[]): MockLink.MockedResponse => ({
  request: { query: ATELIER, variables: { id: "a1" } },
  result: {
    data: {
      atelier: {
        __typename: "Atelier",
        id: "a1",
        name: "Kente House",
        slug: "kente-house",
        description: null,
        logoUrl: null,
        city: null,
        countryCode: "GH",
        isOwner: false,
        viewerPermissions,
      },
    },
  },
});

const totalsMock = (range = JUNE, paid = 15000): MockLink.MockedResponse => ({
  request: { query: ATELIER_FINANCE, variables: { atelierId: "a1", ...range } },
  result: {
    data: {
      atelierFinance: [
        ["PAYMENTS", 2, paid],
        ["OFFLINE", 0, 0],
        ["REFUNDS", 0, 0],
        ["PAID_OUT", 1, 9000],
        ["PAYOUTS_WAITING", 1, 4000],
        ["COSTS", 0, 0],
      ].map(([list, count, totalPesewas]) => ({
        __typename: "AtelierFinanceTotal",
        list,
        count,
        totalPesewas,
      })),
    },
  },
});

const entry = (id: string, overrides = {}) => ({
  __typename: "AtelierFinanceEntry",
  id,
  orderId: `order-${id}`,
  orderReference: `NID-${id}`,
  label: `Garment ${id}`,
  amountPesewas: 5000,
  feePesewas: null,
  status: null,
  date: "2026-06-10T10:00:00Z",
  ...overrides,
});

const entriesMock = (
  list: AtelierFinanceList,
  entries: object[],
  { range = JUNE, page = 1, hasMore = false } = {}
): MockLink.MockedResponse => ({
  request: {
    query: ATELIER_FINANCE_ENTRIES,
    variables: { atelierId: "a1", ...range, list, page },
  },
  result: {
    data: {
      atelierFinanceEntries: {
        __typename: "AtelierFinanceEntryPage",
        hasMore,
        entries,
      },
    },
  },
});

const FINANCE = ["manage_finance", "view_orders"];

function renderPage(mocks: MockLink.MockedResponse[]) {
  render(
    <MockedProvider mocks={mocks}>
      <AtelierFinancePage />
    </MockedProvider>
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 30, 12));
  featureOn.current = true;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("AtelierFinancePage", () => {
  it("shows the totals and the payments behind the first one", async () => {
    renderPage([
      atelierMock(FINANCE),
      totalsMock(),
      entriesMock("PAYMENTS", [entry("1")]),
    ]);

    expect(
      await screen.findByRole("button", { name: /Paid through Nidlo/ })
    ).toHaveTextContent("GHS 150.002 entries");
    expect(
      screen.getAllByRole("button", { name: /entr(y|ies)$/ })
    ).toHaveLength(6);
    const link = await screen.findByRole("link", { name: /Garment 1/ });
    expect(link).toHaveAttribute("href", "/orders/order-1");
    expect(link).toHaveTextContent("10 Jun 2026 · NID-1");
    expect(link).toHaveTextContent("GHS 50.00");
  });

  it("switches to the entries of the total that was tapped", async () => {
    renderPage([
      atelierMock(FINANCE),
      totalsMock(),
      entriesMock("PAYMENTS", [entry("1")]),
      entriesMock("PAYOUTS_WAITING", [
        entry("2", { status: "wallet_pending", feePesewas: 500 }),
      ]),
    ]);

    fireEvent.click(
      await screen.findByRole("button", { name: /Payouts on the way/ })
    );

    const link = await screen.findByRole("link", { name: /Garment 2/ });
    expect(link).toHaveTextContent("Needs a payout account");
    expect(link).toHaveTextContent("after GHS 5.00 fee");
    expect(screen.queryByText("Garment 1")).not.toBeInTheDocument();
  });

  it("adds the next page under the first", async () => {
    const first = Array.from({ length: 20 }, (_, i) => entry(`a${i}`));
    renderPage([
      atelierMock(FINANCE),
      totalsMock(),
      entriesMock("PAYMENTS", first, { hasMore: true }),
      entriesMock("PAYMENTS", [entry("a19"), entry("last")], { page: 2 }),
    ]);

    fireEvent.click(await screen.findByRole("button", { name: "Load more" }));

    expect(await screen.findByText("Garment last")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(21);
    expect(
      screen.queryByRole("button", { name: "Load more" })
    ).not.toBeInTheDocument();
  });

  it("asks again when the dates change, and says when there is nothing", async () => {
    renderPage([
      atelierMock(FINANCE),
      totalsMock(),
      entriesMock("PAYMENTS", [entry("1")]),
      totalsMock(WEEK, 700),
      entriesMock("PAYMENTS", [], { range: WEEK }),
    ]);

    fireEvent.click(await screen.findByRole("button", { name: "Last 7 days" }));

    expect(
      await screen.findByText("Nothing in these dates.")
    ).toBeInTheDocument();
    expect(screen.getByText("GHS 7.00")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "" } });
    expect(
      screen.getByText("Pick both dates to see the numbers.")
    ).toBeInTheDocument();
  });

  it("does not link to orders the viewer can't open", async () => {
    renderPage([
      atelierMock(["manage_finance"]),
      totalsMock(),
      entriesMock("PAYMENTS", [entry("1")]),
    ]);

    expect(await screen.findByText("Garment 1")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Garment 1/ })
    ).not.toBeInTheDocument();
  });

  it.each([
    ["without the permission", ["view_orders"], true],
    ["while the switch is off", FINANCE, false],
  ])("refuses a member %s", async (_, permissions, on) => {
    featureOn.current = on;
    renderPage([atelierMock(permissions)]);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You don't have access to finance for this atelier."
    );
    expect(screen.queryByLabelText("From")).not.toBeInTheDocument();
  });

  it("keeps the dates in reach when the totals fail to load", async () => {
    renderPage([
      atelierMock(FINANCE),
      {
        request: {
          query: ATELIER_FINANCE,
          variables: { atelierId: "a1", ...JUNE },
        },
        error: new Error("boom"),
      },
    ]);

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Couldn't load the finance numbers."
      )
    );
    expect(screen.getByLabelText("From")).toBeInTheDocument();
  });
});
