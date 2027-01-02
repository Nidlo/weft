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
const storeUser: { current: { id: string; features?: string[] } } = {
  current: { id: "u-1" },
};

vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(
    selector: (s: {
      user: { id: string; features?: string[] } | null;
      setUser: typeof setUserSpy;
    }) => T
  ) =>
    selector({
      user: storeUser.current,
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
  storeUser.current = { id: "u-1" };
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

  it("adds I run an atelier while ateliers are on, and sends it through onboarding to the create-atelier step", async () => {
    storeUser.current = { id: "u-1", features: ["ateliers"] };
    becomeDesignerSpy.mockResolvedValue({
      data: { becomeDesigner: { id: "d-1" } },
    });
    render(<RoleSelectionPage />);

    expect(screen.getAllByRole("radio")).toHaveLength(3);
    fireEvent.click(screen.getByRole("radio", { name: /I run an atelier/i }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith(
        "/onboarding?next=/ateliers/new"
      );
    });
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

  it("becomes a designer on Continue, with no code, and routes to /onboarding", async () => {
    becomeDesignerSpy.mockResolvedValue({
      data: { becomeDesigner: { id: "d-1" } },
    });

    render(<RoleSelectionPage />);
    chooseDesigner();

    await waitFor(() => {
      expect(becomeDesignerSpy).toHaveBeenCalledWith();
    });
    await waitFor(() => {
      expect(routerPushSpy).toHaveBeenCalledWith("/onboarding");
    });
    expect(setUserSpy).toHaveBeenCalledWith(
      expect.objectContaining({ isDesigner: true })
    );
    expect(screen.queryByLabelText(/invite code/i)).not.toBeInTheDocument();
  });

  it("shows the server's message and stays on the page when it is refused", async () => {
    becomeDesignerSpy.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [{ message: "Too many attempts. Try again in a minute." }],
      })
    );

    render(<RoleSelectionPage />);
    chooseDesigner();

    expect(
      await screen.findByText("Too many attempts. Try again in a minute.")
    ).toBeInTheDocument();
    expect(toastError).not.toHaveBeenCalled();
    expect(routerPushSpy).not.toHaveBeenCalled();
  });

  it("shows a friendly message when the network fails", async () => {
    becomeDesignerSpy.mockRejectedValue(new TypeError("fetch failed"));

    render(<RoleSelectionPage />);
    chooseDesigner();

    expect(
      await screen.findByText(
        "Couldn't set up your designer profile. Try again."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/fetch failed/)).not.toBeInTheDocument();
  });
});
