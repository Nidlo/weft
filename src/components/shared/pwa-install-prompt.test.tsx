import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import { PwaInstallPrompt } from "./pwa-install-prompt";

const DISMISSED_FLAG = "nidlo:pwa:install-dismissed";

function offerInstall() {
  const event = Object.assign(new Event("beforeinstallprompt"), {
    prompt: async () => {},
    userChoice: Promise.resolve({ outcome: "dismissed", platform: "web" }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
}

describe("PwaInstallPrompt", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing until the browser offers install", () => {
    const { container } = render(<PwaInstallPrompt />);
    expect(container.firstChild).toBeNull();
  });

  it("shows Install and Not now once the browser offers install", () => {
    render(<PwaInstallPrompt />);
    offerInstall();

    expect(
      screen.getByRole("region", { name: "Install Nidlo" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Install" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not now" })).toBeInTheDocument();
  });

  it("hides the prompt and remembers the choice when Not now is pressed", () => {
    render(<PwaInstallPrompt />);
    offerInstall();

    fireEvent.click(screen.getByRole("button", { name: "Not now" }));

    expect(screen.queryByRole("region", { name: "Install Nidlo" })).toBeNull();
    expect(localStorage.getItem(DISMISSED_FLAG)).toBe("1");
  });
});
