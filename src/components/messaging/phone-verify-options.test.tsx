import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

const telegramSpy = vi.fn();
const whatsappSpy = vi.fn();
const setUser = vi.fn();
let status: unknown;
const pollIntervals: number[] = [];

vi.mock("@apollo/client/react", () => ({
  useQuery: (_doc: unknown, options: { pollInterval?: number }) => {
    if (options.pollInterval) pollIntervals.push(options.pollInterval);
    return { data: status };
  },
  useMutation: (doc: { definitions: Array<{ name?: { value: string } }> }) => {
    const name = doc.definitions[0]?.name?.value;
    if (name === "StartTelegramLink") return [telegramSpy, { loading: false }];
    if (name === "StartWhatsappVerification")
      return [whatsappSpy, { loading: false }];
    return [vi.fn(), { loading: false }];
  },
}));

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: { id: "u-1", phone: "" }, setUser }),
}));

const { toastError, toastSuccess } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { error: toastError, success: toastSuccess },
}));

vi.mock("@/components/shared/country-phone-input", () => ({
  CountryPhoneInput: ({ id }: { id?: string }) => <input id={id} />,
}));

import { PhoneVerifyOptions } from "./phone-verify-options";

const UNVERIFIED = {
  me: { id: "u-1", phone: null, phoneVerifiedAt: null },
  contactChannels: [],
};
const VERIFIED_BY_TELEGRAM = {
  me: {
    id: "u-1",
    phone: "+233241234567",
    phoneVerifiedAt: "2026-12-13T10:00:00Z",
  },
  contactChannels: [
    {
      id: "c-1",
      app: "TELEGRAM",
      displayHandle: "@ama",
      verifiedAt: "2026-12-13T10:00:00Z",
    },
  ],
};

const openSpy = vi.fn();

beforeEach(() => {
  status = UNVERIFIED;
  pollIntervals.length = 0;
  [
    telegramSpy,
    whatsappSpy,
    setUser,
    toastError,
    toastSuccess,
    openSpy,
  ].forEach((m) => m.mockReset());
  openSpy.mockReturnValue({});
  vi.stubGlobal("open", openSpy);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function startTelegram(url = "https://t.me/nidlo_bot?start=abc") {
  telegramSpy.mockResolvedValue({
    data: { startTelegramLink: { url, expiresAt: "2026-12-13T10:10:00Z" } },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));
  });
}

describe("<PhoneVerifyOptions />", () => {
  it("offers Telegram, WhatsApp and a code", () => {
    render(<PhoneVerifyOptions />);
    expect(
      screen.getByRole("button", { name: /connect telegram/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /verify on whatsapp/i })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /get a code instead/i })
    );
    expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
  });

  it("opens the bot in a new tab and waits, polling every 3 seconds", async () => {
    const tab = { opener: window as unknown };
    openSpy.mockReturnValue(tab);
    render(<PhoneVerifyOptions />);
    await startTelegram();

    expect(openSpy).toHaveBeenCalledWith(
      "https://t.me/nidlo_bot?start=abc",
      "_blank"
    );
    expect(tab.opener).toBeNull();
    expect(screen.getByText(/waiting for confirmation/i)).toBeInTheDocument();
    expect(pollIntervals).toContain(3000);
  });

  it("shows the verified phone once the bot confirms", async () => {
    const { rerender } = render(<PhoneVerifyOptions />);
    await startTelegram();

    status = VERIFIED_BY_TELEGRAM;
    rerender(<PhoneVerifyOptions />);

    const phone = await screen.findByText("+233241234567");
    expect(phone.parentElement).toHaveTextContent("Verified");
    expect(screen.getByText("Verified")).toHaveAttribute(
      "data-variant",
      "success"
    );
    expect(screen.getByText("@ama").parentElement).toHaveTextContent(
      "Connected"
    );
    expect(screen.getByText("Connected")).toHaveAttribute(
      "data-variant",
      "success"
    );
    expect(
      screen.queryByText(/waiting for confirmation/i)
    ).not.toBeInTheDocument();
    expect(setUser).toHaveBeenCalledWith({ id: "u-1", phone: "+233241234567" });
    expect(toastSuccess).toHaveBeenCalledWith("Phone number verified.");
  });

  it("gives up after 10 minutes", async () => {
    vi.useFakeTimers();
    render(<PhoneVerifyOptions />);
    await startTelegram();

    act(() => {
      vi.advanceTimersByTime(10 * 60 * 1000);
    });

    expect(screen.getByText(/didn't work\? try again/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/waiting for confirmation/i)
    ).not.toBeInTheDocument();
  });

  it("does not open a link outside t.me or wa.me", async () => {
    render(<PhoneVerifyOptions />);
    await startTelegram("https://evil.example/t.me/");

    expect(openSpy).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      "We couldn't open Telegram. Try again."
    );
    expect(
      screen.queryByText(/waiting for confirmation/i)
    ).not.toBeInTheDocument();
  });

  it("shows a friendly error when the link cannot be made", async () => {
    whatsappSpy.mockRejectedValue(new Error("Network error: Failed to fetch"));
    render(<PhoneVerifyOptions />);
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /verify on whatsapp/i })
      );
    });

    expect(toastError).toHaveBeenCalledTimes(1);
    expect(toastError.mock.calls[0][0]).not.toMatch(/network error/i);
  });
});
