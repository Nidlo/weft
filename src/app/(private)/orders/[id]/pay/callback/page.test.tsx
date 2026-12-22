import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const { usePaymentStatusSpy, pushSpy, searchParams } = vi.hoisted(() => ({
  usePaymentStatusSpy: vi.fn(),
  pushSpy: vi.fn(),
  searchParams: { value: new URLSearchParams("reference=REF-1") },
}));

vi.mock("@/lib/hooks/use-payments", () => ({
  usePaymentStatus: (...args: unknown[]) => usePaymentStatusSpy(...args),
}));
vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushSpy }),
  useSearchParams: () => searchParams.value,
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import PaymentCallbackPage from "./page";

function paramsPromise(id: string): Promise<{ id: string }> {
  const value = { id };
  const p = Promise.resolve(value) as Promise<{ id: string }> & {
    status: string;
    value: { id: string };
  };
  p.status = "fulfilled";
  p.value = value;
  return p;
}

function payment(status: string, type = "balance") {
  return { id: "p1", orderId: "o1", amount: 25_000, status, type };
}

beforeEach(() => {
  usePaymentStatusSpy.mockReset();
  pushSpy.mockReset();
  searchParams.value = new URLSearchParams("reference=REF-1");
});

describe("PaymentCallbackPage", () => {
  it("explains a missing reference instead of spinning", async () => {
    searchParams.value = new URLSearchParams("");
    usePaymentStatusSpy.mockReturnValue({ payment: null, loading: false });

    render(<PaymentCallbackPage params={paramsPromise("o1")} />);

    expect(
      await screen.findByText(/couldn't tell which payment/i)
    ).toBeInTheDocument();
  });

  it("explains a lookup error instead of spinning", async () => {
    usePaymentStatusSpy.mockReturnValue({
      payment: null,
      loading: false,
      error: new Error("Failed to fetch"),
    });

    render(<PaymentCallbackPage params={paramsPromise("o1")} />);

    expect(
      await screen.findByText(/couldn't check this payment/i)
    ).toBeInTheDocument();
  });

  it("keeps confirming a pending payment and polls for it", async () => {
    usePaymentStatusSpy.mockReturnValue({
      payment: payment("pending"),
      loading: false,
    });

    render(<PaymentCallbackPage params={paramsPromise("o1")} />);

    expect(
      await screen.findByText(/confirming your payment/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/payment failed/i)).toBeNull();
    const lastCall = usePaymentStatusSpy.mock.calls.at(-1);
    expect(lastCall?.[1]).toEqual({ pollInterval: 3000 });
  });

  it("retries the same kind of payment that failed", async () => {
    usePaymentStatusSpy.mockReturnValue({
      payment: payment("failed", "balance"),
      loading: false,
    });

    render(<PaymentCallbackPage params={paramsPromise("o1")} />);

    (await screen.findByRole("button", { name: /try again/i })).click();
    expect(pushSpy).toHaveBeenCalledWith("/orders/o1/pay?type=balance");
    expect(screen.getByText("Failed")).toHaveAttribute("data-variant", "error");
  });

  it("refuses a reference that belongs to another order", async () => {
    usePaymentStatusSpy.mockReturnValue({
      payment: { ...payment("success"), orderId: "other" },
      loading: false,
    });

    render(<PaymentCallbackPage params={paramsPromise("o1")} />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /couldn't verify that payment/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Not verified")).toHaveAttribute(
      "data-variant",
      "error"
    );
  });
});
