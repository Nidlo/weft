import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import NotFound from "../not-found";
import OfflinePage from "../offline/page";
import UnsubscribePage from "../unsubscribe/page";
import ErrorPage from "../error";

describe("system pages", () => {
  it("404 shows the code and a primary way home", () => {
    render(<NotFound />);
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: /can't find that page/i })
    ).toBeInTheDocument();
    const home = screen.getByRole("link", { name: /go home/i });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveAttribute("data-variant", "default");
  });

  it("offline offers a primary Try again that reloads the current page", () => {
    render(<OfflinePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /you're offline/i })
    ).toBeInTheDocument();
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("unsubscribe always offers a text-only way back", async () => {
    render(
      await UnsubscribePage({
        searchParams: Promise.resolve({ token: "bad" }),
      })
    );
    expect(
      screen.getByRole("link", { name: /back to nidlo/i })
    ).toHaveAttribute("href", "/");
  });

  it("error page retries through reset without showing the raw error", () => {
    const reset = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorPage error={new Error("db exploded")} reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.queryByText(/db exploded/)).not.toBeInTheDocument();
  });
});
