import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { usePreferencesStore } from "@/lib/stores/preferences";
import { useAuthStore } from "@/lib/stores/auth";

const useAuthGuardSpy = vi.fn();

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: (...args: unknown[]) => useAuthGuardSpy(...args),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

import SettingsPage from "./page";

const CLIENT_USER = {
  id: "u-1",
  isDesigner: false,
  isOnboarded: true,
};

const DESIGNER_USER = {
  id: "u-2",
  isDesigner: true,
  isOnboarded: true,
};

beforeEach(() => {
  useAuthGuardSpy.mockReset();
  useAuthStore.setState({ user: null });
});

function switchOn(features = ["account_switcher"]) {
  useAuthStore.setState({
    user: {
      ...CLIENT_USER,
      firstName: null,
      lastName: null,
      fullName: null,
      phone: "",
      email: null,
      avatarUrl: null,
      city: null,
      features,
    },
  });
}

describe("SettingsPage", () => {
  it("offers Become a designer to a client once the account switcher is on", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    const { unmount } = render(<SettingsPage />);
    expect(
      screen.queryByRole("link", { name: /become a designer/i })
    ).not.toBeInTheDocument();
    unmount();

    switchOn();
    render(<SettingsPage />);
    expect(
      screen.getByRole("link", { name: /become a designer/i })
    ).toHaveAttribute("href", "/settings/become-designer");
  });

  it("offers Export my data only while the feature is on", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    const { unmount } = render(<SettingsPage />);
    expect(
      screen.queryByRole("link", { name: /export my data/i })
    ).not.toBeInTheDocument();
    unmount();

    switchOn(["data_export"]);
    render(<SettingsPage />);
    expect(
      screen.getByRole("link", { name: /export my data/i })
    ).toHaveAttribute("href", "/settings/privacy#export-data");
  });

  it("offers Set up client profile to a designer with no client profile", () => {
    switchOn();
    useAuthGuardSpy.mockReturnValue({
      user: { ...DESIGNER_USER, isClient: false },
      isReady: true,
    });
    render(<SettingsPage />);
    expect(
      screen.getByRole("link", { name: /set up client profile/i })
    ).toHaveAttribute("href", "/onboarding/client");
  });

  it("hides Set up client profile once the designer has one", () => {
    switchOn();
    useAuthGuardSpy.mockReturnValue({
      user: { ...DESIGNER_USER, isClient: true },
      isReady: true,
    });
    render(<SettingsPage />);
    expect(
      screen.queryByRole("link", { name: /set up client profile/i })
    ).not.toBeInTheDocument();
  });

  it("never offers Become a designer to a designer", () => {
    switchOn();
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<SettingsPage />);
    expect(
      screen.queryByRole("link", { name: /become a designer/i })
    ).not.toBeInTheDocument();
  });

  it("renders the loading skeleton while the auth guard isn't ready", () => {
    useAuthGuardSpy.mockReturnValue({ user: null, isReady: false });
    const { container } = render(<SettingsPage />);
    expect(
      container.querySelectorAll("[data-slot=skeleton]").length
    ).toBeGreaterThan(0);
  });

  it("renders the editorial header + back link", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /^settings$/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/back to profile/i)).toBeInTheDocument();
  });

  it("renders the configuration tiles (Notifications, Privacy, About) for clients", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);
    expect(
      screen.getByRole("link", { name: /notifications/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^privacy/i })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /about nidlo/i })
    ).toBeInTheDocument();
  });

  it("does not duplicate Profile-owned tiles (Account, Earnings) on Settings", () => {
    useAuthGuardSpy.mockReturnValue({ user: DESIGNER_USER, isReady: true });
    render(<SettingsPage />);
    expect(
      screen.queryByRole("link", { name: /^account/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /^earnings/i })
    ).not.toBeInTheDocument();
  });

  it("does not duplicate Profile-owned sign-out actions", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);
    expect(
      screen.queryByRole("button", { name: /^log out$/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /sign out of all devices/i })
    ).not.toBeInTheDocument();
  });

  it("surfaces Delete account in the Danger zone", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);
    expect(screen.getByText(/danger zone/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /delete account/i })
    ).toHaveAttribute("href", "/settings/delete-account");
  });

  it("links to Phone & messaging apps instead of a coming-soon phone tile", () => {
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);
    expect(
      screen.getByRole("link", { name: /phone & messaging apps/i })
    ).toHaveAttribute("href", "/settings/messaging");
    expect(screen.queryByText(/^coming soon$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/change phone number/i)).not.toBeInTheDocument();
  });

  it("renders the image-quality picker with standard selected by default", () => {
    usePreferencesStore.setState({
      measurementUnit: "inches",
      imageQuality: "standard",
      _hasHydrated: true,
    });
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);

    expect(
      screen.getByRole("radiogroup", { name: /image quality/i })
    ).toBeInTheDocument();
    const standardOption = screen.getByRole("radio", { name: /standard/i });
    expect(standardOption).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: /data saver/i })).toHaveAttribute(
      "aria-checked",
      "false"
    );
    expect(standardOption).toHaveAttribute("data-active", "true");
    expect(
      screen.getByRole("radio", { name: /data saver/i })
    ).not.toHaveAttribute("data-active");
  });

  it("updates the store when a different quality option is picked", () => {
    usePreferencesStore.setState({
      measurementUnit: "inches",
      imageQuality: "standard",
      _hasHydrated: true,
    });
    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);

    fireEvent.click(screen.getByRole("radio", { name: /data saver/i }));
    expect(usePreferencesStore.getState().imageQuality).toBe("saver");

    fireEvent.click(screen.getByRole("radio", { name: /high quality/i }));
    expect(usePreferencesStore.getState().imageQuality).toBe("high");
  });

  it("offers Vacation mode to designers only while the feature is on", () => {
    const designer = { ...CLIENT_USER, isDesigner: true };
    const tile = () => screen.queryByRole("link", { name: /vacation mode/i });

    switchOn([]);
    useAuthGuardSpy.mockReturnValue({ user: designer, isReady: true });
    const off = render(<SettingsPage />);
    expect(tile()).not.toBeInTheDocument();
    off.unmount();

    switchOn(["vacation_mode"]);
    const on = render(<SettingsPage />);
    expect(tile()).toHaveAttribute("href", "/settings/vacation");
    on.unmount();

    useAuthGuardSpy.mockReturnValue({ user: CLIENT_USER, isReady: true });
    render(<SettingsPage />);
    expect(tile()).not.toBeInTheDocument();
  });
});
