import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";

import { SET_DESIGNER_SAVED } from "@/lib/graphql/mutations/saved-profile";
import {
  SAVED_PROFILE_IDS,
  SAVED_PROFILES,
} from "@/lib/graphql/queries/saved-profile";

const auth = vi.hoisted(() => ({
  user: { id: "me" },
  isAuthenticated: true,
  isLoading: false,
  _hasHydrated: true,
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(selector: (s: typeof auth) => T) => selector(auth),
}));
const guardSpy = vi.hoisted(() => vi.fn());
vi.mock("@/lib/hooks/use-auth-guard", () => ({ useAuthGuard: guardSpy }));
vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import SavedPage from "./page";

const DESIGNER = {
  id: "d1",
  firstName: "Ama",
  lastName: "Owusu",
  fullName: "Ama Owusu",
  displayName: "Ama Studio",
  slug: "ama",
  avatarUrl: null,
  city: "Accra",
  specializations: [],
  pricingMin: null,
  pricingMax: null,
  ratingAvg: 4.5,
  totalReviews: 2,
  ordersCompleted: 3,
  isAcceptingOrders: true,
  profileCompleteness: 80,
  distance: null,
};
const ATELIER = {
  id: "a1",
  name: "Kente House",
  slug: "kente-house",
  logoUrl: null,
  city: "Kumasi",
};

const ids = (savedProfileIds: string[]) => ({
  request: { query: SAVED_PROFILE_IDS },
  result: { data: { savedProfileIds } },
});
const list = (designers: object[], ateliers: object[]) => ({
  request: { query: SAVED_PROFILES },
  result: { data: { savedProfiles: { designers, ateliers } } },
});

function renderPage(mocks: object[]) {
  return render(
    <MockedProvider mocks={mocks as never}>
      <SavedPage />
    </MockedProvider>
  );
}

beforeEach(() => {
  guardSpy.mockReset();
  guardSpy.mockReturnValue({ isReady: true });
});

describe("SavedPage", () => {
  it("lists saved designers and ateliers", async () => {
    renderPage([ids(["d1", "a1"]), list([DESIGNER], [ATELIER])]);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: /Ama Studio/ })
    ).toHaveAttribute("href", "/designer/ama");
    expect(screen.getByRole("link", { name: /Kente House/ })).toHaveAttribute(
      "href",
      "/a/kente-house"
    );
  });

  it("drops a designer as soon as the heart is tapped again", async () => {
    const user = userEvent.setup();
    renderPage([
      ids(["d1", "a1"]),
      list([DESIGNER], [ATELIER]),
      {
        request: {
          query: SET_DESIGNER_SAVED,
          variables: { id: "d1", saved: false },
        },
        result: { data: { setDesignerSaved: false } },
      },
    ]);

    await user.click(
      await screen.findByRole("button", {
        name: "Remove Ama Studio from saved",
      })
    );

    await waitFor(() =>
      expect(screen.queryByText("Ama Studio")).not.toBeInTheDocument()
    );
    expect(screen.getByText("Kente House")).toBeInTheDocument();
  });

  it("points to search when nothing is saved", async () => {
    renderPage([ids([]), list([], [])]);

    expect(await screen.findByText(/Nothing saved yet/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Find a designer" })
    ).toHaveAttribute("href", "/search");
  });

  it("offers another try when the list fails to load", async () => {
    const user = userEvent.setup();
    renderPage([
      ids(["a1"]),
      { request: { query: SAVED_PROFILES }, error: new Error("boom") },
      list([], [ATELIER]),
    ]);

    await user.click(await screen.findByRole("button", { name: "Try again" }));

    const section = await screen.findByText("Ateliers");
    expect(
      within(section.parentElement!).getByText("Kente House")
    ).toBeInTheDocument();
  });

  it("waits for sign-in to be checked", () => {
    guardSpy.mockReturnValue({ isReady: false });
    renderPage([ids([])]);

    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
