import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

type Options = { variables: Record<string, string>; skip: boolean };

const { atelierResult, insightsResult, insightsSpy } = vi.hoisted(() => ({
  atelierResult: { current: {} as Record<string, unknown> },
  insightsResult: { current: {} as Record<string, unknown> },
  insightsSpy: vi.fn<(options: unknown) => void>(),
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }) }));
vi.mock("@apollo/client/react", async () => {
  const docs = await vi.importActual<
    typeof import("@/lib/graphql/queries/atelier")
  >("@/lib/graphql/queries/atelier");
  return {
    useQuery: (doc: unknown, options: Options) => {
      if (doc === docs.ATELIER) return atelierResult.current;
      insightsSpy(options);
      return options.skip ? {} : insightsResult.current;
    },
  };
});
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true }),
}));
vi.mock("@/lib/features", () => ({ useFeature: () => true }));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import AtelierInsightsPage from "./page";

const kofi = {
  userId: "u-kofi",
  name: "Kofi",
  started: 8,
  openNow: 3,
  finished: 8,
  avgStepHours: 60,
  onTimeRate: 0.75,
  changesRequested: 2,
};
const ama = {
  userId: "u-ama",
  name: "Ama",
  started: 0,
  openNow: 0,
  finished: 0,
  avgStepHours: null,
  onTimeRate: null,
  changesRequested: 0,
};

const lastOptions = () => insightsSpy.mock.lastCall?.[0] as Options;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 30, 12));
  insightsSpy.mockReset();
  atelierResult.current = {
    data: {
      atelier: {
        id: "a1",
        isOwner: false,
        viewerPermissions: ["see_insights"],
      },
    },
  };
  insightsResult.current = { data: { atelierInsights: [kofi, ama] } };
});

afterEach(() => {
  vi.useRealTimers();
});

describe("AtelierInsightsPage", () => {
  it("shows each member's numbers for the last 30 days", () => {
    render(<AtelierInsightsPage />);

    expect(lastOptions().variables).toEqual({
      atelierId: "a1",
      from: "2026-06-01",
      to: "2026-06-30",
    });
    const [first, second] = screen.getAllByRole("listitem");
    expect(within(first).getByText("Kofi")).toBeInTheDocument();
    expect(within(first).getByText("2.5 days")).toBeInTheDocument();
    expect(within(first).getByText("75% · 6 of 8")).toBeInTheDocument();
    expect(within(second).getAllByText("n/a")).toHaveLength(2);
  });

  it("asks again when the range changes", () => {
    render(<AtelierInsightsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Last 7 days" }));
    expect(lastOptions().variables).toMatchObject({
      from: "2026-06-24",
      to: "2026-06-30",
    });

    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-05-01" },
    });
    expect(lastOptions().variables.from).toBe("2026-05-01");

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "" } });
    expect(lastOptions().skip).toBe(true);
    expect(
      screen.getByText("Pick both dates to see the numbers.")
    ).toBeInTheDocument();
  });

  it("refuses a member without the permission and asks for nothing", () => {
    atelierResult.current = {
      data: {
        atelier: {
          id: "a1",
          isOwner: false,
          viewerPermissions: ["view_orders"],
        },
      },
    };
    render(<AtelierInsightsPage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "You don't have access to insights for this atelier."
    );
    expect(insightsSpy.mock.calls.every(([o]) => (o as Options).skip)).toBe(
      true
    );
    expect(screen.queryByText("Kofi")).not.toBeInTheDocument();
  });

  it("keeps the range controls when the server refuses the range", () => {
    insightsResult.current = { error: new Error("boom") };
    render(<AtelierInsightsPage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't load the insights."
    );
    expect(screen.getByLabelText("From")).toBeInTheDocument();
  });
});
