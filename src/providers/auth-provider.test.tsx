import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

const { querySpy } = vi.hoisted(() => ({ querySpy: vi.fn() }));
vi.mock("@/lib/graphql/client", () => ({ apolloClient: { query: querySpy } }));
vi.mock("@/lib/graphql/csrf", () => ({
  ensureCsrfCookie: () => Promise.resolve(),
  resetCsrfState: () => undefined,
}));

import { AuthProvider } from "./auth-provider";
import { useAuthStore } from "@/lib/stores/auth";

const cachedUser = {
  id: "u1",
  firstName: "Yaa",
  lastName: null,
  fullName: "Yaa",
  phone: "",
  email: null,
  avatarUrl: null,
  city: null,
  isDesigner: false,
  isOnboarded: true,
};

beforeEach(() => {
  querySpy.mockReset();
  useAuthStore.setState({
    user: cachedUser,
    isAuthenticated: true,
    isLoading: true,
    _hasHydrated: true,
  });
});

describe("AuthProvider", () => {
  it("signs out a stale session the server rejects", async () => {
    querySpy.mockRejectedValue(
      new CombinedGraphQLErrors({ errors: [{ message: "Unauthenticated." }] })
    );

    render(<AuthProvider>app</AuthProvider>);

    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
  });

  it("keeps the cached user when the server cannot be reached", async () => {
    querySpy.mockRejectedValue(new Error("Failed to fetch"));

    render(<AuthProvider>app</AuthProvider>);

    await waitFor(() => expect(useAuthStore.getState().isLoading).toBe(false));
    expect(useAuthStore.getState().user?.id).toBe("u1");
  });
});
