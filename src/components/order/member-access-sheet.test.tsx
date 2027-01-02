import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { mutateSpy } = vi.hoisted(() => ({
  mutateSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
}));

vi.mock("@apollo/client/react", () => ({
  useMutation: () => [mutateSpy, { loading: false }],
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { toast } from "sonner";
import type { GqlOrderMemberAccess } from "@/types/graphql";
import { MemberAccessSheet } from "./member-access-sheet";

const kojo: GqlOrderMemberAccess = {
  userId: "u-kojo",
  name: "Kojo",
  roleName: "Designer",
  permissions: ["see_materials", "see_comments"],
  overrides: [],
};

function open(members = [kojo], onChanged = vi.fn()) {
  render(
    <MemberAccessSheet orderId="o1" members={members} onChanged={onChanged} />
  );
  fireEvent.click(screen.getByRole("button", { name: "Who sees what" }));
  return onChanged;
}

beforeEach(() => {
  mutateSpy.mockReset().mockResolvedValue({});
});

describe("MemberAccessSheet", () => {
  it("shows each part as the member holds it", async () => {
    open();

    expect(
      await screen.findByRole("switch", { name: "Price" })
    ).not.toBeChecked();
    expect(screen.getByRole("switch", { name: "Materials" })).toBeChecked();
  });

  it("opens the price on this order for one member", async () => {
    const onChanged = open();

    fireEvent.click(await screen.findByRole("switch", { name: "Price" }));

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: {
          orderId: "o1",
          userId: "u-kojo",
          permission: "see_price",
          allowed: true,
        },
      })
    );
    expect(onChanged).toHaveBeenCalled();
  });

  it("goes back to the role default", async () => {
    open([
      {
        ...kojo,
        permissions: ["see_price", "see_materials", "see_comments"],
        overrides: [{ permission: "see_price", allowed: true }],
      },
    ]);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Use role default for Price for Kojo",
      })
    );

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: {
          orderId: "o1",
          userId: "u-kojo",
          permission: "see_price",
          allowed: null,
        },
      })
    );
  });

  it("shows a safe message when the change is refused", async () => {
    mutateSpy.mockRejectedValue(new Error("boom"));
    open();

    fireEvent.click(await screen.findByRole("switch", { name: "Price" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });
});
