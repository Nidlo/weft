import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

const becomeDesignerSpy = vi.fn<(options?: unknown) => Promise<unknown>>();

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [becomeDesignerSpy, { loading: false }],
}));

const routerPushSpy = vi.fn<(href: string) => void>();
const routerReplaceSpy = vi.fn<(href: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushSpy,
    replace: routerReplaceSpy,
    back: vi.fn(),
  }),
}));

vi.mock("@/lib/hooks/use-auth-guard", () => ({
  useAuthGuard: () => ({ isReady: true, user: null, isAuthenticated: true }),
}));

const setUserSpy = vi.fn<(...args: unknown[]) => void>();

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(
    selector: (s: {
      user: { id: string } | null;
      setUser: typeof setUserSpy;
    }) => T
  ) =>
    selector({
      user: { id: "u-1" },
      setUser: setUserSpy,
    }),
}));

const { toastSuccess, toastInfo, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn<(msg: string) => void>(),
  toastInfo: vi.fn<(msg: string) => void>(),
  toastError: vi.fn<(msg: string) => void>(),
}));

vi.mock("sonner", () => ({
  toast: { success: toastSuccess, info: toastInfo, error: toastError },
}));

import RoleSelectionPage from "./page";

beforeEach(() => {
  becomeDesignerSpy.mockReset();
  routerPushSpy.mockReset();
  routerReplaceSpy.mockReset();
  setUserSpy.mockReset();
  toastSuccess.mockReset();
  toastInfo.mockReset();
  toastError.mockReset();
});

function chooseDesigner(): void {
  fireEvent.click(screen.getByRole("radio", { name: /I'm a designer/i }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

function submitInvite(code: string): void {
  fireEvent.change(screen.getByLabelText(/invite code/i), {
    target: { value: code },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /continue as designer/i })
  );
}

describe("RoleSelectionPage", () => {
  it("renders the client and designer cards with Continue disabled", () => {
    render(<RoleSelectionPage />);

    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(
      screen.getByRole("radio", { name: /I want clothes made/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: /I'm a designer/i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/I run a workshop/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("selects a card from the keyboard and enables Continue", () => {
    render(<RoleSelectionPage />);
    const client = screen.getByRole("radio", { name: /I want clothes made/i });

    client.focus();
    fireEvent.click(client);

    expect(client).toBeChecked();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("routes a client to /onboarding/client without firing the designer mutation", async () => {
    render(<RoleSelectionPage />);

    fireEvent.click(
      screen.getByRole("radio", { name: /I want clothes made/i })
    );
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/onboarding/client");
    });
    expect(becomeDesignerSpy).not.toHaveBeenCalled();
  });

  it("asks for the invite code, then becomes a designer and routes to /onboarding", async () => {
    becomeDesignerSpy.mockResolvedValue({
      data: { becomeDesigner: { id: "d-1" } },
    });

    render(<RoleSelectionPage />);
    chooseDesigner();
    expect(becomeDesignerSpy).not.toHaveBeenCalled();

    submitInvite(" abcd2345efgh ");

    await waitFor(() => {
      expect(becomeDesignerSpy).toHaveBeenCalledWith({
        variables: { inviteCode: "abcd2345efgh" },
      });
    });
    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/onboarding");
    });
    expect(setUserSpy).toHaveBeenCalledWith(
      expect.objectContaining({ isDesigner: true })
    );
  });

  it("shows the server's message inline when the invite code is refused", async () => {
    becomeDesignerSpy.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [
          { message: "That invite code isn't valid or has already been used." },
        ],
      })
    );

    render(<RoleSelectionPage />);
    chooseDesigner();
    submitInvite("WRONG");

    expect(
      await screen.findByText(
        "That invite code isn't valid or has already been used."
      )
    ).toBeInTheDocument();
    const input = screen.getByLabelText(/invite code/i);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveFocus();
    expect(toastError).not.toHaveBeenCalled();
    expect(routerPushSpy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "WRONG2" } });
    expect(
      screen.queryByText(/isn't valid or has already been used/)
    ).not.toBeInTheDocument();
  });

  it("shows a friendly message when the invite check fails on the network", async () => {
    becomeDesignerSpy.mockRejectedValue(new TypeError("fetch failed"));

    render(<RoleSelectionPage />);
    chooseDesigner();
    submitInvite("ABCD");

    expect(
      await screen.findByText("Couldn't check your invite code. Try again.")
    ).toBeInTheDocument();
    expect(screen.queryByText(/fetch failed/)).not.toBeInTheDocument();
  });
});
