import { describe, it, expect, vi, beforeEach } from "vitest";

const { mutate, clearStore } = vi.hoisted(() => ({
  mutate: vi.fn<(options: unknown) => Promise<unknown>>(),
  clearStore: vi.fn<() => Promise<unknown>>(),
}));

vi.mock("@/lib/graphql/client", () => ({
  apolloClient: { mutate, clearStore },
}));

import { switchContextAndReload } from "./context-switch";

const assign = vi.fn<(url: string) => void>();

beforeEach(() => {
  mutate.mockReset().mockResolvedValue({});
  clearStore.mockReset().mockResolvedValue([]);
  assign.mockReset();
  Object.defineProperty(window, "location", {
    value: { ...window.location, assign },
    writable: true,
  });
});

describe("switchContextAndReload", () => {
  it("switches on the server, clears cached queries, then reloads", async () => {
    await switchContextAndReload("organization", "a1", "/ateliers/a1");

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { kind: "organization", id: "a1" } })
    );
    expect(clearStore).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith("/ateliers/a1");
  });

  it("stays on the page when the server refuses", async () => {
    mutate.mockRejectedValue(new Error("no"));

    await expect(switchContextAndReload("designer", null)).rejects.toThrow();
    expect(clearStore).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });
});
