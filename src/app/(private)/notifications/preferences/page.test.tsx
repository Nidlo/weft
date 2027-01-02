import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

const testSpy = vi.fn();
const quietSpy = vi.fn();

const MATRIX = {
  notificationMatrix: {
    quietHoursStart: "22:00",
    quietHoursEnd: "07:00",
    rows: [
      {
        category: "ORDERS",
        label: "Orders",
        types: ["order_created"],
        cells: [
          { channel: "IN_APP", enabled: true, available: true },
          { channel: "PUSH", enabled: true, available: false },
          { channel: "EMAIL", enabled: true, available: true },
          { channel: "SMS", enabled: false, available: false },
          { channel: "TELEGRAM", enabled: true, available: true },
          { channel: "WHATSAPP", enabled: false, available: false },
        ],
      },
      {
        category: "TEAM",
        label: "Team",
        types: ["order_check_in", "stage_finished", "order_late"],
        cells: [
          { channel: "IN_APP", enabled: true, available: true },
          { channel: "PUSH", enabled: true, available: true },
          { channel: "EMAIL", enabled: false, available: true },
          { channel: "SMS", enabled: false, available: false },
          { channel: "TELEGRAM", enabled: false, available: true },
          { channel: "WHATSAPP", enabled: false, available: false },
        ],
      },
    ],
  },
};

const CHANNELS = {
  contactChannels: [
    { id: "c-1", app: "TELEGRAM", displayHandle: "@ama", isPrimary: true },
  ],
};

vi.mock("@apollo/client/react", () => ({
  useQuery: (doc: { definitions: Array<{ name?: { value: string } }> }) => ({
    data:
      doc.definitions[0]?.name?.value === "ContactChannels" ? CHANNELS : MATRIX,
  }),
  useMutation: (doc: { definitions: Array<{ name?: { value: string } }> }) => {
    const name = doc.definitions[0]?.name?.value;
    if (name === "SendTestMessage") return [testSpy, { loading: false }];
    if (name === "UpdateQuietHours") return [quietSpy, { loading: false }];
    return [vi.fn(), { loading: false }];
  },
}));

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ user: { id: "u-1" }, isReady: true }),
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

const { toastSuccess, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: toastSuccess, error: toastError },
}));

import NotificationPreferencesPage from "./page";

beforeEach(() => {
  testSpy.mockReset();
  quietSpy.mockReset();
  toastSuccess.mockReset();
  toastError.mockReset();
});

describe("NotificationPreferencesPage", () => {
  it("shows the grid and the saved quiet hours", () => {
    render(<NotificationPreferencesPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Notification settings" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Orders by Telegram" })
    ).toBeChecked();
    expect(screen.getByRole("switch", { name: "Team by Push" })).toBeChecked();
    expect(
      screen.getByRole("switch", { name: "Team by Email" })
    ).not.toBeChecked();
    expect(screen.getByLabelText("Start")).toHaveValue("22:00");
    expect(screen.getByLabelText("End")).toHaveValue("07:00");
  });

  it("lists connected apps and sends a test message", async () => {
    testSpy.mockResolvedValue({ data: { sendTestMessage: true } });
    render(<NotificationPreferencesPage />);

    expect(screen.getByText("@ama")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Disconnect" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Make primary" })
    ).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Send test message" })
      );
    });

    expect(testSpy).toHaveBeenCalledWith({
      variables: { channel: "TELEGRAM" },
    });
    expect(toastSuccess).toHaveBeenCalledWith("Test sent. Check Telegram.");
    expect(
      screen.getByRole("button", { name: "Test Email" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Test Push" })
    ).not.toBeInTheDocument();
  });

  it("shows the limit message when too many tests were sent", async () => {
    testSpy.mockRejectedValue(
      new Error("You've sent a few tests already. Try again later.")
    );
    render(<NotificationPreferencesPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Send test message" })
      );
    });

    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it("saves edited quiet hours", async () => {
    quietSpy.mockResolvedValue({ data: { updateQuietHours: true } });
    render(<NotificationPreferencesPage />);

    fireEvent.change(screen.getByLabelText("Start"), {
      target: { value: "23:00" },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /save quiet hours/i })
      );
    });

    expect(quietSpy).toHaveBeenCalledWith({
      variables: { start: "23:00", end: "07:00" },
    });
  });
});
