import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ user: { id: "u-1" }, isReady: true }),
}));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@apollo/client/react", () => ({
  useMutation: () => [vi.fn(), { loading: false }],
}));
vi.mock("@/lib/graphql/client", () => ({
  apolloClient: { clearStore: vi.fn() },
}));

import DeleteAccountPage from "./page";

describe("DeleteAccountPage", () => {
  it("keeps the delete button disabled until the phrase is typed", () => {
    render(<DeleteAccountPage />);
    const button = screen.getByRole("button", {
      name: /deactivate my account/i,
    });
    const input = screen.getByLabelText(/to enable the delete button/i);
    expect(input).toHaveAttribute("aria-required", "true");
    expect(button).toBeDisabled();

    fireEvent.change(input, { target: { value: "delet" } });
    expect(button).toBeDisabled();

    fireEvent.change(input, { target: { value: "delete" } });
    expect(button).toBeEnabled();
  });

  it("relabels the button when immediate deletion is chosen", () => {
    render(<DeleteAccountPage />);
    fireEvent.click(screen.getByLabelText(/delete immediately/i));
    expect(
      screen.getByRole("button", { name: /delete permanently now/i })
    ).toBeDisabled();
  });
});
