import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { ResponseCountdown } from "./response-countdown";

const inMinutes = (minutes: number): string =>
  new Date(Date.now() + minutes * 60 * 1000).toISOString();

/**
 * The component renders a chip whose text + color refreshes every minute
 * as the response window narrows. These tests pin both the initial paint
 * and the tick-driven update - without the timer, a 23h59m chip stays
 * "23h left" forever after one minute, which is the exact bug a passing
 * helper test wouldn't catch. (FE-NIDLO-ORDER-02 / B102)
 */
describe("<ResponseCountdown />", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Pin "now" so the math is deterministic.
    vi.setSystemTime(new Date("2026-05-03T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the initial remaining-time text on first paint", () => {
    const respondBy = inMinutes(23 * 60);

    render(<ResponseCountdown respondBy={respondBy} />);

    expect(screen.getByText("Designer has 23h left")).toBeInTheDocument();
  });

  it("uses the muted tone when more than 1h remains", () => {
    const respondBy = inMinutes(19 * 60);
    const { container } = render(<ResponseCountdown respondBy={respondBy} />);

    const span = container.querySelector("span[role='status']");
    expect(span?.className).toContain("text-muted-foreground");
  });

  it("escalates to warning tone in the last hour", () => {
    const respondBy = inMinutes(30);
    const { container } = render(<ResponseCountdown respondBy={respondBy} />);

    const span = container.querySelector("span[role='status']");
    expect(span?.className).toContain("text-status-warning-fg");
    expect(screen.getByText(/^Designer has \d+m left$/)).toBeInTheDocument();
  });

  it("renders the expired sentinel + error tone past cutoff", () => {
    const respondBy = inMinutes(-60);
    const { container } = render(<ResponseCountdown respondBy={respondBy} />);

    expect(screen.getByText("Response window expired")).toBeInTheDocument();
    const span = container.querySelector("span[role='status']");
    expect(span?.className).toContain("text-status-error-fg");
  });

  it("re-renders every minute as the window narrows", () => {
    // 58m 59s remaining → ceil(58.98m) = "59m left". After 1 minute the
    // component's setInterval fires, the chip recomputes against the new
    // wall-clock, and the label drops to "58m left".
    const respondBy = inMinutes(59 - 1 / 60);
    const { container } = render(<ResponseCountdown respondBy={respondBy} />);

    expect(container.textContent).toContain("Designer has 59m left");

    // `advanceTimersByTime` advances both the fake timer clock AND
    // Date.now() - the component's setInterval fires at +60s and
    // `new Date()` inside the callback reads the same advanced clock.
    act(() => {
      vi.advanceTimersByTime(60 * 1000);
    });

    expect(container.textContent).toContain("Designer has 58m left");
  });

  it("declares aria-live polite + role=status for screen readers", () => {
    const respondBy = inMinutes(24 * 60);
    const { container } = render(<ResponseCountdown respondBy={respondBy} />);

    const span = container.querySelector("span[role='status']");
    expect(span).not.toBeNull();
    expect(span?.getAttribute("aria-live")).toBe("polite");
  });

  it("clears the interval on unmount (no leak on route change)", () => {
    const clearSpy = vi.spyOn(globalThis, "clearInterval");
    const respondBy = inMinutes(24 * 60);
    const { unmount } = render(<ResponseCountdown respondBy={respondBy} />);

    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
