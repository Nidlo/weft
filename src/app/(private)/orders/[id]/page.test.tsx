import { Suspense } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const useAuthGuardSpy = vi.fn();
const useOrderSpy = vi.fn();
const updateOrderStatusSpy = vi.fn();
const startTeamConversationSpy = vi.fn();

vi.mock("@/lib/hooks/use-atelier-permission", () => ({
  useAtelierPermission: () => ({
    atelierId: null,
    atelier: null,
    allowed: false,
    loading: false,
  }),
}));

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("@/lib/hooks/use-orders", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/hooks/use-orders")>()),
  useOrder: (...args: unknown[]) => useOrderSpy(...args),
  useAnswerOffer: () => ({
    acceptOffer: vi.fn(),
    declineOffer: vi.fn(),
    accepting: false,
    declining: false,
  }),
  useProposeOrderPrice: () => ({ proposeOrderPrice: vi.fn(), loading: false }),
  useCancelOrder: () => ({ cancelOrder: vi.fn(), loading: false }),
  useConfirmDelivery: () => ({ confirmDelivery: vi.fn(), loading: false }),
  usePauseOrder: () => ({ pauseOrder: vi.fn(), loading: false }),
  useUpdateOrderStatus: () => ({
    updateOrderStatus: updateOrderStatusSpy,
    loading: false,
  }),
}));

vi.mock("@/lib/hooks/use-messages", () => ({
  useStartConversation: () => ({
    startConversation: vi.fn(),
    loading: false,
  }),
  useStartTeamConversation: () => ({
    startTeamConversation: startTeamConversationSpy,
    loading: false,
  }),
}));

vi.mock("@/providers/realtime-context", () => ({
  useRealtime: () => ({ echo: null }),
}));

vi.mock("@/lib/hooks/use-echo-reconnect", () => ({
  useEchoReconnect: () => undefined,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={src} alt={alt} />;
  },
}));

vi.mock("@/components/order/order-progress-bar", () => ({
  OrderProgressBar: () => <div data-testid="progress-bar" />,
}));

vi.mock("@/components/order/order-timeline", () => ({
  OrderTimeline: () => <div data-testid="order-timeline" />,
}));

vi.mock("@/components/order/response-countdown", () => ({
  ResponseCountdown: () => <div data-testid="response-countdown" />,
}));

vi.mock("@/components/order/designer-response-sheet", () => ({
  DesignerResponseSheet: () => <div data-testid="designer-response-sheet" />,
}));

vi.mock("@/components/order/cost-book-panel", () => ({
  CostBookPanel: () => <div data-testid="cost-book" />,
}));

vi.mock("@/components/order/member-access-sheet", () => ({
  MemberAccessSheet: () => <button type="button">Who sees what</button>,
}));
vi.mock("@/components/order/order-again-button", () => ({
  OrderAgainButton: () => <button type="button">Order again</button>,
}));
vi.mock("@/components/orders/order-edit-sheet", () => ({
  OrderEditSheet: () => <div data-testid="order-edit-sheet" />,
}));

vi.mock("@/components/payment/payment-section", () => ({
  PaymentSection: () => <div data-testid="payment-section" />,
}));

vi.mock("@/components/payment/payout-section", () => ({
  PayoutSection: () => <div data-testid="payout-section" />,
}));

vi.mock("@/components/payment/external-payment-section", () => ({
  ExternalPaymentSection: () => <div data-testid="external-payment-section" />,
}));

vi.mock("@/components/reviews/review-prompt-dialog", () => ({
  ReviewPromptDialog: () => null,
}));

vi.mock("@/components/reviews/star-rating", () => ({
  StarRating: () => <div data-testid="star-rating" />,
}));

import OrderDetailPage from "./page";

const CLIENT_USER = { id: "u-client", isOnboarded: true };

const ORDER_FIXTURE = {
  id: "order-abcdef12",
  status: "confirmed",
  clientId: "u-client",
  designerId: "u-designer",
  designer: { id: "u-designer", fullName: "Adwoa Studio" },
  client: { id: "u-client", fullName: "Kofi Mensah" },
  budgetMin: 50000,
  budgetMax: 200000,
  confirmedPrice: 150000,
  counterPrice: null,
  isRush: false,
  isInternal: false,
  hasLinkedClient: true,
  deadline: new Date(Date.now() + 14 * 86400_000).toISOString(),
  createdAt: new Date().toISOString(),
  blueprint: {
    garment_type: "kaba_and_slit",
    occasion: "wedding",
    fabric_type: "ankara",
  },
  payments: [],
  payouts: [],
  externalPayments: [],
  paymentSummary: null,
  measurement: null,
  conversation: null,
  notes: null,
  updates: [],
  materials: [],
  review: null,
  deliveredAt: null,
  offers: [],
  clientName: null,
  clientPhone: null,
  clientDisplayName: null,
  deadlineStart: null,
};

// React 19's `use()` only reads thenables synchronously when they are tagged
// as already-fulfilled. A bare `Promise.resolve()` doesn't expose those
// internal status/value fields, so the test would suspend forever.
function makePromise<T>(value: T): Promise<T> {
  const p = Promise.resolve(value) as Promise<T> & {
    status: string;
    value: T;
  };
  p.status = "fulfilled";
  p.value = value;
  return p;
}

function renderWithSuspense(ui: React.ReactElement) {
  return render(
    <Suspense fallback={<div data-testid="suspense" />}>{ui}</Suspense>
  );
}

beforeEach(() => {
  useAuthGuardSpy.mockReset();
  useOrderSpy.mockReset();
});

describe("OrderDetailPage", () => {
  it("shows the loading skeleton while the auth guard isn't ready", async () => {
    useAuthGuardSpy.mockReturnValue({ user: null, isReady: false });
    useOrderSpy.mockReturnValue({
      order: null,
      loading: true,
      refetch: vi.fn(),
    });
    const { container } = renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
    );
    await waitFor(() => {
      expect(
        container.querySelectorAll("[data-slot=skeleton]").length
      ).toBeGreaterThan(0);
    });
  });

  it("shows a friendly not-found state when the order is missing", async () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: null,
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "missing" })} />
    );
    expect(
      await screen.findByRole("heading", { level: 2, name: /order not found/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to orders/i })
    ).toBeInTheDocument();
  });

  it.each([true, false])(
    "offers to report a problem only when the server allows it: %s",
    async (allowed) => {
      useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
      useOrderSpy.mockReturnValue({
        order: {
          ...ORDER_FIXTURE,
          viewerCanReportProblem: allowed,
          dispute: null,
        },
        loading: false,
        refetch: vi.fn(),
      });
      renderWithSuspense(
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      );
      await screen.findByRole("heading", { level: 1 });

      expect(
        screen.queryAllByRole("button", { name: "Report a problem" })
      ).toHaveLength(allowed ? 1 : 0);
    }
  );

  it("renders the editorial header with garment type + status pill", async () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: ORDER_FIXTURE,
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: /kaba and slit/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/confirmed/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Adwoa Studio/i)).toBeInTheDocument();
  });

  it("renders the budget + confirmed price cells", async () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: ORDER_FIXTURE,
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
    );
    // Wait for the page to mount + assert budget label appears at least once
    await screen.findByRole("heading", { level: 1, name: /kaba and slit/i });
    expect(screen.getAllByText(/budget/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/confirmed/i).length).toBeGreaterThan(0);
  });

  it("hides the price from an atelier member whose role can't see it", async () => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-member", isOnboarded: true },
      isReady: true,
    });
    useOrderSpy.mockReturnValue({
      order: {
        ...ORDER_FIXTURE,
        budgetMin: null,
        budgetMax: null,
        viewerCan: ["see_materials", "see_comments"],
        memberAccess: [],
      },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /kaba and slit/i })
    ).toBeInTheDocument();
    expect(screen.queryByText("Budget & price")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Who sees what" })
    ).not.toBeInTheDocument();
  });

  it("offers the owner who sees what on an atelier order", async () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: {
        ...ORDER_FIXTURE,
        viewerCan: [
          "see_price",
          "see_cost_book",
          "see_materials",
          "see_comments",
        ],
        memberAccess: [
          {
            userId: "u-kojo",
            name: "Kojo",
            roleName: "Designer",
            permissions: ["see_materials"],
            overrides: [],
          },
        ],
      },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
    );

    expect(
      await screen.findByRole("button", { name: "Who sees what" })
    ).toBeInTheDocument();
    expect(screen.getByText("Budget & price")).toBeInTheDocument();
  });

  it("moves an order on its own stages to the next named stage", async () => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-designer", isOnboarded: true },
      isReady: true,
    });
    updateOrderStatusSpy.mockReset().mockResolvedValue({});
    useOrderSpy.mockReturnValue({
      order: {
        ...ORDER_FIXTURE,
        status: "finishing",
        currentStepId: "s4",
        steps: [
          { id: "s1", name: "Fabric", position: 1, mapsTo: "fabric_ready" },
          { id: "s2", name: "Cut", position: 2, mapsTo: "cutting" },
          { id: "s3", name: "Sew", position: 3, mapsTo: "sewing" },
          { id: "s4", name: "Bead", position: 4, mapsTo: "finishing" },
          { id: "s5", name: "Press", position: 5, mapsTo: "finishing" },
          { id: "s6", name: "Ready", position: 6, mapsTo: "ready" },
        ],
      },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <MockedProvider mocks={[]}>
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      </MockedProvider>
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /advance to press/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /move to press/i }));

    await waitFor(() =>
      expect(updateOrderStatusSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: "order-abcdef12",
          status: "finishing",
          stepId: "s5",
        })
      )
    );
  });

  it("starts a confirmed order at a later stage", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    HTMLElement.prototype.hasPointerCapture = vi.fn(() => false);
    HTMLElement.prototype.releasePointerCapture = vi.fn();
    const user = userEvent.setup();
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-designer", isOnboarded: true },
      isReady: true,
    });
    updateOrderStatusSpy.mockReset().mockResolvedValue({});
    useOrderSpy.mockReturnValue({
      order: { ...ORDER_FIXTURE, status: "confirmed", steps: [] },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <MockedProvider mocks={[]}>
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      </MockedProvider>
    );

    await user.click(
      await screen.findByRole("button", { name: /advance to fabric ready/i })
    );
    await user.click(screen.getByRole("combobox", { name: "Start at" }));
    await user.click(await screen.findByRole("option", { name: "Sewing" }));
    await user.click(screen.getByRole("button", { name: /move to sewing/i }));

    await waitFor(() =>
      expect(updateOrderStatusSpy).toHaveBeenCalledWith(
        expect.objectContaining({ orderId: "order-abcdef12", status: "sewing" })
      )
    );
  });

  it("shows the offers with an answer for the person the open one was made to", async () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: {
        ...ORDER_FIXTURE,
        status: "pending",
        confirmedPrice: null,
        counterPrice: 180000,
        offers: [
          {
            id: "offer-1",
            authorId: "u-designer",
            amount: 180000,
            deadline: null,
            message: "Beading takes longer.",
            state: "open",
            createdAt: "2026-12-30T10:00:00Z",
          },
        ],
      },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <MockedProvider mocks={[]}>
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      </MockedProvider>
    );

    expect(
      await screen.findByRole("heading", { name: "Offers" })
    ).toBeInTheDocument();
    expect(screen.getByText("Beading takes longer.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept" })).toBeInTheDocument();
  });

  it("offers the team chat only to people on the order's team", async () => {
    const user = userEvent.setup();
    useAuthGuardSpy.mockReturnValue({
      user: { id: "u-designer", isOnboarded: true },
      isReady: true,
    });
    startTeamConversationSpy.mockReset().mockResolvedValue("team-1");
    useOrderSpy.mockReturnValue({
      order: { ...ORDER_FIXTURE, activity: [] },
      loading: false,
      refetch: vi.fn(),
    });
    const { unmount } = renderWithSuspense(
      <MockedProvider mocks={[]}>
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      </MockedProvider>
    );

    await user.click(await screen.findByRole("button", { name: /team chat/i }));
    expect(startTeamConversationSpy).toHaveBeenCalledWith("order-abcdef12");
    unmount();

    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: { ...ORDER_FIXTURE, activity: null },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
    );
    await screen.findByRole("heading", { level: 1, name: /kaba and slit/i });
    expect(
      screen.queryByRole("button", { name: /team chat/i })
    ).not.toBeInTheDocument();
  });

  it.each([
    ["the client of a delivered order", "u-client", "delivered", true],
    ["the client of a ready order", "u-client", "ready", false],
    ["the client of a cancelled order", "u-client", "cancelled", false],
    ["the designer", "u-designer", "delivered", false],
  ])("offers to order again: %s", async (_, userId, status, offered) => {
    useAuthGuardSpy.mockReturnValue({
      user: { id: userId, isOnboarded: true },
      isReady: true,
    });
    useOrderSpy.mockReturnValue({
      order: { ...ORDER_FIXTURE, status },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <MockedProvider mocks={[]}>
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      </MockedProvider>
    );

    await screen.findByRole("heading", { level: 1, name: /kaba and slit/i });
    expect(
      screen.queryAllByRole("button", { name: "Order again" })
    ).toHaveLength(offered ? 1 : 0);
  });

  it.each([
    ["the designer still has to answer", "2026-12-31T10:00:00Z", 1],
    ["the designer has answered", null, 0],
  ])("counts down only while %s", async (_, respondBy, shown) => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    useOrderSpy.mockReturnValue({
      order: { ...ORDER_FIXTURE, status: "pending", respondBy },
      loading: false,
      refetch: vi.fn(),
    });
    renderWithSuspense(
      <MockedProvider mocks={[]}>
        <OrderDetailPage params={makePromise({ id: "order-abcdef12" })} />
      </MockedProvider>
    );

    await screen.findByRole("heading", { level: 1, name: /kaba and slit/i });
    expect(screen.queryAllByTestId("response-countdown")).toHaveLength(shown);
  });
});
