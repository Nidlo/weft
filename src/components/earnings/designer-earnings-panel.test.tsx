import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

const useDesignerEarningsDashboardSpy = vi.fn();

vi.mock("@/lib/hooks/use-earnings", () => ({
  useDesignerEarningsDashboard: () => useDesignerEarningsDashboardSpy(),
}));

import { DesignerEarningsPanel } from "./designer-earnings-panel";
import type {
  EarningsBucket,
  GqlDesignerEarningsDashboard,
} from "@/types/graphql";

const STORAGE_KEY = "nidlo.earnings.buckets";

function dashboardWith(
  overrides: Partial<
    Record<
      EarningsBucket,
      { thisMonth?: number; allTime?: number; count?: number }
    >
  > = {},
  recent: GqlDesignerEarningsDashboard["recent"] = []
): GqlDesignerEarningsDashboard {
  const buckets = (
    [
      "APP_PAID_OUT",
      "APP_AWAITING_PAYOUT",
      "OFFLINE_CONFIRMED",
      "OFFLINE_PENDING",
      "UNPAID",
    ] as EarningsBucket[]
  ).map((bucket) => {
    const o = overrides[bucket] ?? {};
    return {
      bucket,
      thisMonth: { count: o.count ?? 0, netPesewas: o.thisMonth ?? 0 },
      allTime: { count: o.count ?? 0, netPesewas: o.allTime ?? 0 },
    };
  });
  return { buckets, recent };
}

beforeEach(() => {
  useDesignerEarningsDashboardSpy.mockReset();
  window.localStorage.clear();
  // Module-level selection cache invalidates on storage events. Dispatching
  // one here resets it between tests so state from a previous test doesn't
  // leak into the next.
  window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
});

describe("<DesignerEarningsPanel />", () => {
  it("renders all 5 bucket rows under their group headers", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith({
        APP_PAID_OUT: { allTime: 125_000, count: 4 },
        OFFLINE_CONFIRMED: { allTime: 25_000, count: 2 },
        UNPAID: { allTime: 69_000, count: 1 },
      }),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    // Group headers + bucket subtitles can share words ("through the app"
    // also appears in a subtitle), so check we found at least one match.
    expect(screen.getAllByText(/through the app/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/outside the app/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/still owed/i).length).toBeGreaterThan(0);

    expect(screen.getByText(/^reached you$/i)).toBeInTheDocument();
    expect(screen.getByText(/couldn't reach you yet/i)).toBeInTheDocument();
    expect(screen.getByText(/confirmed by you/i)).toBeInTheDocument();
    expect(screen.getByText(/pending your review/i)).toBeInTheDocument();
    expect(screen.getByText(/^not paid yet$/i)).toBeInTheDocument();
  });

  it("defaults every bucket to enabled when there is no saved selection", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith(),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    expect(screen.getByText(/counting 5 of 5 buckets/i)).toBeInTheDocument();
    const rows = screen.getAllByRole("button", { pressed: true });
    expect(rows).toHaveLength(5);
  });

  it("sums all-time across only the enabled buckets in the headline", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith({
        APP_PAID_OUT: { allTime: 100_000, count: 1 },
        OFFLINE_CONFIRMED: { allTime: 50_000, count: 1 },
        UNPAID: { allTime: 200_000, count: 1 },
      }),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);

    // All 5 active -> headline = 100 + 50 + 200 = 350.
    expect(screen.getAllByText(/GHS 3,500/).length).toBeGreaterThan(0);

    // Disable UNPAID -> headline = 100 + 50 = 150.
    fireEvent.click(screen.getByRole("button", { name: /not paid yet/i }));
    expect(screen.getAllByText(/GHS 1,500/).length).toBeGreaterThan(0);
    expect(screen.getByText(/counting 4 of 5 buckets/i)).toBeInTheDocument();
  });

  it("persists the selection to localStorage and restores it on next mount", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith({
        APP_PAID_OUT: { allTime: 100_000, count: 1 },
        UNPAID: { allTime: 50_000, count: 1 },
      }),
      loading: false,
      refetch: vi.fn(),
    });

    const { unmount } = render(<DesignerEarningsPanel />);
    fireEvent.click(screen.getByRole("button", { name: /not paid yet/i }));

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(saved.UNPAID).toBe(false);
    expect(saved.APP_PAID_OUT).toBe(true);

    unmount();

    render(<DesignerEarningsPanel />);
    expect(screen.getByText(/counting 4 of 5 buckets/i)).toBeInTheDocument();
  });

  it("filters the recent activity feed to the enabled buckets only", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith(
        { APP_PAID_OUT: { allTime: 50_000, count: 1 } },
        [
          {
            id: "p1",
            bucket: "APP_PAID_OUT",
            orderId: "0190abcd",
            netPesewas: 50_000,
            dateIso: "2026-05-18T10:00:00Z",
            requiresAction: false,
          },
          {
            id: "u1",
            bucket: "UNPAID",
            orderId: "0190efef",
            netPesewas: 75_000,
            dateIso: "2026-05-17T10:00:00Z",
            requiresAction: false,
          },
        ]
      ),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);
    expect(screen.getByText(/GHS 500\.00/)).toBeInTheDocument();
    expect(screen.getByText(/GHS 750\.00/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /not paid yet/i }));
    expect(screen.queryByText(/GHS 750\.00/)).toBeNull();
    expect(screen.getByText(/GHS 500\.00/)).toBeInTheDocument();
  });

  it("renders the Review affordance on rows with requiresAction = true", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith(
        { OFFLINE_PENDING: { allTime: 30_000, count: 1 } },
        [
          {
            id: "ep1",
            bucket: "OFFLINE_PENDING",
            orderId: "0190ggg",
            netPesewas: 30_000,
            dateIso: "2026-05-21T10:00:00Z",
            requiresAction: true,
          },
        ]
      ),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);
    const review = screen.getByText(/^review$/i);
    expect(review).toBeInTheDocument();
    const link = review.closest("a");
    expect(link).toHaveAttribute("href", "/orders/0190ggg");
  });

  it("flags the OFFLINE_PENDING bucket header with an Action chip when items are present", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith({
        OFFLINE_PENDING: { allTime: 30_000, count: 1 },
      }),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);
    const row = screen.getByRole("button", {
      name: /pending your review/i,
    });
    expect(within(row).getByText(/action/i)).toBeInTheDocument();
  });

  it("renders skeletons while loading + no dashboard yet", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: null,
      loading: true,
      refetch: vi.fn(),
    });

    const { container } = render(<DesignerEarningsPanel />);
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length
    ).toBeGreaterThan(0);
  });

  it("renders the empty state when the query resolved but returned nothing", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: null,
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);
    expect(screen.getByText(/no earnings data yet/i)).toBeInTheDocument();
  });

  it("links the header to the full /earnings report", () => {
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: dashboardWith(),
      loading: false,
      refetch: vi.fn(),
    });

    render(<DesignerEarningsPanel />);
    const link = screen.getByRole("link", { name: /full report/i });
    expect(link).toHaveAttribute("href", "/earnings");
  });

  it("offers a retry instead of the empty state when the query fails", () => {
    const refetch = vi.fn();
    useDesignerEarningsDashboardSpy.mockReturnValue({
      dashboard: null,
      loading: false,
      error: new Error("Network down"),
      refetch,
    });

    render(<DesignerEarningsPanel />);
    expect(
      screen.getByText("Couldn't load your earnings.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/no earnings data yet/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/network down/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
