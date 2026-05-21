import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock the hook directly - we want to drive the panel's UI from each test
// without spinning up an Apollo MockedProvider for a single query.
const useDesignerEarningsDashboardSpy = vi.fn();

vi.mock("@/lib/hooks/use-earnings", () => ({
  useDesignerEarningsDashboard: () => useDesignerEarningsDashboardSpy(),
}));

import { DesignerEarningsPanel } from "./designer-earnings-panel";
import type { GqlDesignerEarningsDashboard } from "@/types/graphql";

const emptyDashboard: GqlDesignerEarningsDashboard = {
  thisMonth: {
    ordersCount: 0,
    grossPesewas: 0,
    feePesewas: 0,
    netPesewas: 0,
    paidOutPesewas: 0,
    awaitingPayoutSetupPesewas: 0,
    breakdown: [],
  },
  last30Days: {
    ordersCount: 0,
    grossPesewas: 0,
    feePesewas: 0,
    netPesewas: 0,
    paidOutPesewas: 0,
    awaitingPayoutSetupPesewas: 0,
    breakdown: [],
  },
  allTime: {
    ordersCount: 0,
    grossPesewas: 0,
    feePesewas: 0,
    netPesewas: 0,
    paidOutPesewas: 0,
    awaitingPayoutSetupPesewas: 0,
    breakdown: [],
  },
  recent: [],
};

beforeEach(() => {
  useDesignerEarningsDashboardSpy.mockReset();
});

describe("<DesignerEarningsPanel />", () => {
  it("renders the empty state when the designer has zero all-time orders", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: emptyDashboard,
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    expect(screen.getByText(/no earnings yet/i)).toBeInTheDocument();
    expect(
      screen.getByText(/once a client pays for an order/i)
    ).toBeInTheDocument();
  });

  it("renders three window tiles when the designer has earnings", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: {
        ...emptyDashboard,
        thisMonth: {
          ...emptyDashboard.thisMonth,
          ordersCount: 4,
          netPesewas: 125_000, // GHS 1,250
          awaitingPayoutSetupPesewas: 0,
        },
        allTime: {
          ...emptyDashboard.allTime,
          ordersCount: 42,
          netPesewas: 1_840_000, // GHS 18,400
        },
      },
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    expect(screen.getByText(/this month/i)).toBeInTheDocument();
    expect(screen.getByText(/all-time/i)).toBeInTheDocument();
    expect(screen.getByText(/awaiting setup/i)).toBeInTheDocument();
    // GHS 1,250 may render in both the tile and the pace projection's
    // "Currently ..." trailer - check at least one is present.
    expect(screen.getAllByText(/GHS 1,250/).length).toBeGreaterThan(0);
    expect(screen.getByText(/GHS 18,400/)).toBeInTheDocument();
    expect(screen.getByText(/4 orders net/i)).toBeInTheDocument();
    expect(screen.getByText(/42 orders net/i)).toBeInTheDocument();
  });

  it("shows the 'set up payout' CTA when funds are stuck on wallet setup", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: {
        ...emptyDashboard,
        thisMonth: {
          ...emptyDashboard.thisMonth,
          ordersCount: 1,
          netPesewas: 50_000,
          awaitingPayoutSetupPesewas: 50_000,
        },
        allTime: {
          ...emptyDashboard.allTime,
          ordersCount: 1,
          netPesewas: 50_000,
        },
      },
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    const cta = screen.getByRole("link", { name: /set up payout/i });
    expect(cta).toBeInTheDocument();
    expect(cta).toHaveAttribute("href", "/profile/payout-accounts");
  });

  it("renders the recent transactions list when payouts are present", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: {
        ...emptyDashboard,
        allTime: {
          ...emptyDashboard.allTime,
          ordersCount: 2,
          netPesewas: 23_500,
        },
        recent: [
          {
            payoutId: "p1",
            orderId: "0190abc1-2345-6789-abcd-ef0123456789",
            grossPesewas: 16_667,
            feePesewas: 1_667,
            netPesewas: 15_000,
            status: "success",
            transferredAt: "2026-05-18T10:00:00Z",
            createdAt: "2026-05-18T09:55:00Z",
          },
          {
            payoutId: "p2",
            orderId: "0190def1-2345-6789-abcd-ef0123456789",
            grossPesewas: 9_445,
            feePesewas: 945,
            netPesewas: 8_500,
            status: "wallet_pending",
            transferredAt: null,
            createdAt: "2026-05-19T14:00:00Z",
          },
        ],
      },
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    expect(screen.getByText(/recent transactions/i)).toBeInTheDocument();
    expect(screen.getByText(/GHS 150\.00 net/i)).toBeInTheDocument();
    expect(screen.getByText(/GHS 85\.00 net/i)).toBeInTheDocument();
    expect(screen.getByText(/paid to your momo/i)).toBeInTheDocument();
    expect(screen.getByText(/awaiting payout setup/i)).toBeInTheDocument();
  });

  it("links the header to the full earnings report", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: emptyDashboard,
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    const link = screen.getByRole("link", { name: /view report/i });
    expect(link).toHaveAttribute("href", "/earnings");
  });

  it("renders skeletons on initial load (dashboard null + loading true)", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: null,
      loading: true,
      error: undefined,
      refetch: vi.fn(),
    });

    const { container } = render(<DesignerEarningsPanel />);

    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length
    ).toBeGreaterThan(0);
  });
});
