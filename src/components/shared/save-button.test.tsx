import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";
import { toast } from "sonner";

import {
  SET_ATELIER_SAVED,
  SET_DESIGNER_SAVED,
} from "@/lib/graphql/mutations/saved-profile";
import { SAVED_PROFILE_IDS } from "@/lib/graphql/queries/saved-profile";
import type { DesignerCard as DesignerCardType } from "@/types/graphql";

const { pushSpy, auth } = vi.hoisted(() => ({
  pushSpy: vi.fn(),
  auth: {
    user: { id: "me" } as { id: string } | null,
    isAuthenticated: true,
    isLoading: false,
    _hasHydrated: true,
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushSpy }) }));
vi.mock("@/lib/stores/auth", () => ({
  useAuthStore: <T,>(selector: (s: typeof auth) => T) => selector(auth),
}));

import { DesignerCard } from "./designer-card";
import { SaveButton } from "./save-button";

const savedIds = (ids: string[]) => ({
  request: { query: SAVED_PROFILE_IDS },
  result: { data: { savedProfileIds: ids } },
});

const setDesigner = (saved: boolean, outcome: object) => ({
  request: { query: SET_DESIGNER_SAVED, variables: { id: "d1", saved } },
  delay: 60,
  ...outcome,
});

function renderHeart(
  mocks: object[],
  props: Partial<React.ComponentProps<typeof SaveButton>> = {}
) {
  return render(
    <MockedProvider mocks={mocks as never}>
      <SaveButton kind="designer" id="d1" name="Ama" {...props} />
    </MockedProvider>
  );
}

const heart = () => screen.getByRole("button");
const ready = () => waitFor(() => expect(heart()).toBeEnabled());

beforeEach(() => {
  pushSpy.mockReset();
  vi.mocked(toast.error).mockReset();
  auth.user = { id: "me" };
  auth.isAuthenticated = true;
  window.history.replaceState({}, "", "/search?sort=rating");
});

describe("SaveButton", () => {
  it("fills at once and shows a loader until the save lands", async () => {
    const user = userEvent.setup();
    renderHeart([
      savedIds([]),
      setDesigner(true, { result: { data: { setDesignerSaved: true } } }),
    ]);
    await ready();
    expect(heart()).toHaveAccessibleName("Save Ama");

    await user.click(heart());

    expect(heart()).toHaveAttribute("aria-pressed", "true");
    expect(heart()).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(heart()).not.toHaveAttribute("aria-busy"));
    expect(heart()).toHaveAccessibleName("Remove Ama from saved");
  });

  it("ignores a second tap while the first is saving", async () => {
    const user = userEvent.setup();
    renderHeart([
      savedIds([]),
      setDesigner(true, { result: { data: { setDesignerSaved: true } } }),
    ]);
    await ready();

    await user.click(heart());
    await user.click(heart());

    await waitFor(() => expect(heart()).not.toHaveAttribute("aria-busy"));
    expect(heart()).toHaveAttribute("aria-pressed", "true");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("removes a saved designer", async () => {
    const user = userEvent.setup();
    renderHeart([
      savedIds(["d1"]),
      setDesigner(false, { result: { data: { setDesignerSaved: false } } }),
    ]);
    await waitFor(() =>
      expect(heart()).toHaveAttribute("aria-pressed", "true")
    );

    await user.click(heart());

    await waitFor(() => expect(heart()).not.toHaveAttribute("aria-busy"));
    expect(heart()).toHaveAttribute("aria-pressed", "false");
  });

  it("goes back and says why when the server refuses", async () => {
    const user = userEvent.setup();
    renderHeart([
      savedIds([]),
      setDesigner(true, {
        result: {
          errors: [{ message: "This profile is no longer available." }],
        },
      }),
    ]);
    await ready();

    await user.click(heart());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "This profile is no longer available."
      )
    );
    expect(heart()).toHaveAttribute("aria-pressed", "false");
  });

  it("hides technical detail when the network fails", async () => {
    const user = userEvent.setup();
    renderHeart([
      savedIds([]),
      setDesigner(true, { error: new Error("ECONNREFUSED 127.0.0.1") }),
    ]);
    await ready();

    await user.click(heart());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Couldn't update your saved list. Try again."
      )
    );
  });

  it("saves an atelier with its own mutation", async () => {
    const user = userEvent.setup();
    renderHeart(
      [
        savedIds([]),
        {
          request: {
            query: SET_ATELIER_SAVED,
            variables: { id: "a1", saved: true },
          },
          result: { data: { setAtelierSaved: true } },
        },
      ],
      { kind: "atelier", id: "a1", name: "Kente House" }
    );
    await ready();

    await user.click(heart());

    await waitFor(() =>
      expect(heart()).toHaveAccessibleName("Remove Kente House from saved")
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("asks signed-out visitors to sign in, then returns them", async () => {
    auth.user = null;
    auth.isAuthenticated = false;
    const user = userEvent.setup();
    renderHeart([]);

    await user.click(heart());

    expect(pushSpy).toHaveBeenCalledWith(
      `/auth?next=${encodeURIComponent("/search?sort=rating")}`
    );
  });

  it("is not shown on your own profile", () => {
    renderHeart([savedIds([])], { id: "me" });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("DesignerCard", () => {
  it("keeps the heart outside the link to the profile", async () => {
    const designer = {
      id: "d1",
      displayName: "Ama",
      slug: "ama",
      specializations: [],
      ratingAvg: 4.5,
      totalReviews: 2,
      isAcceptingOrders: true,
    } as unknown as DesignerCardType;
    render(
      <MockedProvider mocks={[savedIds([])] as never}>
        <DesignerCard designer={designer} />
      </MockedProvider>
    );
    await ready();

    expect(screen.getByRole("link")).toHaveAttribute("href", "/designer/ama");
    expect(screen.getByRole("link")).not.toContainElement(heart());
  });
});
