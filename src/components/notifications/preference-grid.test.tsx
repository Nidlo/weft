import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import type { NotificationRow } from "@/types/graphql";

const saveSpy = vi.fn();

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [saveSpy, { loading: false }],
}));

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));

import { PreferenceGrid } from "./preference-grid";

const cells = (overrides: Partial<Record<string, [boolean, boolean]>> = {}) =>
  (["IN_APP", "PUSH", "EMAIL", "SMS", "TELEGRAM", "WHATSAPP"] as const).map(
    (channel) => {
      const [enabled, available] = overrides[channel] ?? [false, true];
      return { channel, enabled, available };
    }
  );

const ROWS: NotificationRow[] = [
  {
    category: "ORDERS",
    label: "Orders",
    types: ["order_created"],
    cells: cells({
      IN_APP: [true, true],
      PUSH: [true, true],
      WHATSAPP: [false, false],
    }),
  },
  {
    category: "MARKETING",
    label: "News and offers",
    types: [],
    cells: cells({ IN_APP: [true, true], WHATSAPP: [false, false] }),
  },
];

beforeEach(() => {
  saveSpy.mockReset();
  toastError.mockReset();
});

describe("<PreferenceGrid />", () => {
  it("shows every category with a labelled switch per channel", () => {
    render(<PreferenceGrid rows={ROWS} />);

    expect(screen.getByText("Orders")).toBeInTheDocument();
    expect(screen.getByText("News and offers")).toBeInTheDocument();
    expect(screen.getAllByRole("switch")).toHaveLength(12);
    expect(
      screen.getByRole("switch", { name: "Orders by Push" })
    ).toBeChecked();
    expect(
      screen.getByRole("switch", { name: "Orders by In-app" })
    ).toBeDisabled();
  });

  it("disables a channel that isn't connected and offers Connect", () => {
    render(<PreferenceGrid rows={ROWS} />);

    expect(
      screen.getByRole("switch", { name: "Orders by WhatsApp" })
    ).toBeDisabled();
    const connect = screen.getAllByRole("link", { name: "Connect" });
    expect(connect.length).toBeGreaterThan(0);
    expect(connect[0]).toHaveAttribute("href", "/settings/messaging");
  });

  it("saves one cell and shows it busy until the save finishes", async () => {
    let finish: () => void = () => {};
    saveSpy.mockImplementation(
      () => new Promise<void>((resolve) => (finish = resolve))
    );
    render(<PreferenceGrid rows={ROWS} />);

    const sms = screen.getByRole("switch", { name: "News and offers by SMS" });
    await act(async () => {
      fireEvent.click(sms);
    });

    expect(saveSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { category: "MARKETING", channel: "SMS", enabled: true },
      })
    );
    expect(sms).toBeChecked();
    expect(sms).toBeDisabled();
    expect(sms).toHaveAttribute("aria-busy", "true");
    expect(screen.getByLabelText("Saving")).toBeInTheDocument();

    await act(async () => finish());
    expect(screen.queryByLabelText("Saving")).not.toBeInTheDocument();
  });

  it("puts the switch back and explains when the save fails", async () => {
    saveSpy.mockRejectedValue(new Error("boom"));
    render(<PreferenceGrid rows={ROWS} />);

    const push = screen.getByRole("switch", { name: "Orders by Push" });
    await act(async () => {
      fireEvent.click(push);
    });

    expect(push).toBeChecked();
    expect(toastError).toHaveBeenCalledWith(
      "Couldn't save that change. Try again."
    );
  });
});
