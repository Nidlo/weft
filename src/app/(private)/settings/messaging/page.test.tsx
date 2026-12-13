import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ user: { id: "u-1" }, isReady: true }),
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/components/messaging/phone-verify-options", () => ({
  PhoneVerifyOptions: () => <div data-testid="phone-verify-options" />,
}));

import MessagingSettingsPage from "./page";

describe("MessagingSettingsPage", () => {
  it("shows the phone and chat app options", () => {
    render(<MessagingSettingsPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /phone & messaging apps/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId("phone-verify-options")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to settings/i })
    ).toHaveAttribute("href", "/settings");
  });
});
