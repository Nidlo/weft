import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { ShareButtons } from "./share-buttons";

const URL_TO_SHARE = "https://nidlo.test/designer/ama";

describe("ShareButtons", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("names the icon-only WhatsApp link and puts the message in its href", () => {
    render(<ShareButtons url={URL_TO_SHARE} title="Ama Couture" />);

    const link = screen.getByRole("link", { name: "Share on WhatsApp" });
    const href = link.getAttribute("href") ?? "";
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href)).toContain(URL_TO_SHARE);
    expect(link.textContent).toBe("");
  });

  it("copies the link and announces it as copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<ShareButtons url={URL_TO_SHARE} title="Ama Couture" />);

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(writeText).toHaveBeenCalledWith(URL_TO_SHARE);
    expect(
      await screen.findByRole("button", { name: "Link copied" })
    ).toBeTruthy();
  });
});
