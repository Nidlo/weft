import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import {
  nextOrderStep,
  formatPesewas,
  formatPesewasShort,
  getDaysUntilDeadline,
  getDeadlineColor,
  getResponseTimeColor,
  getResponseTimeLeft,
  getReviewDeadlineLabel,
  getStatusConfig,
  isDesignerComplete,
  isTerminalStatus,
  pesewasToGhs,
  skippedStages,
  stageName,
  startOptions,
} from "./order";

describe("formatPesewas", () => {
  it("formats whole-cedi amounts", () => {
    expect(formatPesewas(10000)).toBe("GHS 100.00");
  });

  it("formats fractional pesewas with two decimals", () => {
    expect(formatPesewas(12345)).toBe("GHS 123.45");
  });

  it("formats zero", () => {
    expect(formatPesewas(0)).toBe("GHS 0.00");
  });

  it("rounds-to-string predictably for sub-pesewa values", () => {
    // Pesewas are integer; the helper still tolerates non-integer math
    // upstream by rendering two decimals after the divide.
    expect(formatPesewas(1)).toBe("GHS 0.01");
    expect(formatPesewas(50)).toBe("GHS 0.50");
  });
});

describe("formatPesewasShort", () => {
  it("drops trailing zeros for whole-cedi amounts", () => {
    expect(formatPesewasShort(150_000)).toBe("GHS 1,500");
    expect(formatPesewasShort(100)).toBe("GHS 1");
  });

  it("keeps significant decimals", () => {
    expect(formatPesewasShort(12_345)).toBe("GHS 123.45");
  });

  it("formats zero as plain GHS 0", () => {
    expect(formatPesewasShort(0)).toBe("GHS 0");
  });

  it("uses thousands separator", () => {
    expect(formatPesewasShort(1_000_000)).toBe("GHS 10,000");
  });
});

describe("pesewasToGhs", () => {
  it("returns the bare two-decimal cedi amount with no prefix", () => {
    expect(pesewasToGhs(10_000)).toBe("100.00");
    expect(pesewasToGhs(12_345)).toBe("123.45");
    expect(pesewasToGhs(50)).toBe("0.50");
    expect(pesewasToGhs(0)).toBe("0.00");
  });
});

describe("getDaysUntilDeadline / getDeadlineColor", () => {
  // Pin "now" so the day math is deterministic. 2026-05-10T12:00:00Z.
  const NOW = new Date("2026-05-10T12:00:00.000Z").getTime();

  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  // Helper to build a deadline relative to NOW.
  const inDays = (days: number) =>
    new Date(NOW + days * 24 * 60 * 60 * 1000).toISOString();

  it("renders 'Due today' for today's deadline", () => {
    expect(getDaysUntilDeadline(inDays(0))).toBe("Due today");
  });

  it("renders 'Due tomorrow' for +1 day", () => {
    expect(getDaysUntilDeadline(inDays(1))).toBe("Due tomorrow");
  });

  it("renders Nd left for future deadlines", () => {
    expect(getDaysUntilDeadline(inDays(5))).toBe("5d left");
    expect(getDaysUntilDeadline(inDays(30))).toBe("30d left");
  });

  it("renders Nd overdue for past deadlines", () => {
    expect(getDaysUntilDeadline(inDays(-3))).toBe("3d overdue");
  });

  it("uses semantic error tone for past-due", () => {
    expect(getDeadlineColor(inDays(-1))).toBe("text-status-error");
  });

  it("uses error-fg tone within the 7-day window", () => {
    expect(getDeadlineColor(inDays(3))).toBe("text-status-error-fg");
  });

  it("uses warning-fg tone within the 14-day window", () => {
    expect(getDeadlineColor(inDays(10))).toBe("text-status-warning-fg");
  });

  it("falls back to muted for distant deadlines", () => {
    expect(getDeadlineColor(inDays(30))).toBe("text-muted-foreground");
  });

  // Production bug regression: a delivered (or cancelled / declined)
  // order whose deadline has passed was rendering "Nd overdue" in red
  // forever. Terminal statuses must stop the clock.
  describe("terminal statuses stop the overdue clock", () => {
    it.each(["delivered", "cancelled", "declined"])(
      "suppresses the countdown label for %s",
      (status) => {
        expect(getDaysUntilDeadline(inDays(-30), status)).toBe("");
        expect(getDaysUntilDeadline(inDays(5), status)).toBe("");
      }
    );

    it.each(["delivered", "cancelled", "declined"])(
      "uses muted (not error) styling for %s, even when the deadline is in the past",
      (status) => {
        expect(getDeadlineColor(inDays(-30), status)).toBe(
          "text-muted-foreground"
        );
      }
    );

    it("stops the clock at 'ready' too - the designer is done, only client confirmation is missing", () => {
      // Old semantic said the deadline still mattered at ready. The
      // designer is the only party with the dial here; once the garment
      // is finished, penalising them in red for a delay they can't
      // influence (waiting on client to confirm) is wrong. Callers swap
      // in an "Awaiting client confirmation" cue instead.
      expect(getDaysUntilDeadline(inDays(-3), "ready")).toBe("");
      expect(getDeadlineColor(inDays(-1), "ready")).toBe(
        "text-muted-foreground"
      );
    });

    it("isDesignerComplete covers ready + every terminal status", () => {
      expect(isDesignerComplete("ready")).toBe(true);
      expect(isDesignerComplete("delivered")).toBe(true);
      expect(isDesignerComplete("cancelled")).toBe(true);
      expect(isDesignerComplete("declined")).toBe(true);
      // Active production stages must NOT be designer-complete.
      expect(isDesignerComplete("pending")).toBe(false);
      expect(isDesignerComplete("confirmed")).toBe(false);
      expect(isDesignerComplete("finishing")).toBe(false);
      expect(isDesignerComplete(null)).toBe(false);
      expect(isDesignerComplete(undefined)).toBe(false);
    });

    it("isTerminalStatus stays the narrow set - ready is NOT terminal", () => {
      // ready is designer-complete but the order itself hasn't ended;
      // the client confirmation is still pending.
      expect(isTerminalStatus("ready")).toBe(false);
      expect(isTerminalStatus("delivered")).toBe(true);
      expect(isTerminalStatus("cancelled")).toBe(true);
      expect(isTerminalStatus("declined")).toBe(true);
    });

    it("preserves the legacy behaviour when status isn't passed", () => {
      // Existing callers that haven't been updated yet still see the
      // same output. The fix is opt-in via the new second argument.
      expect(getDaysUntilDeadline(inDays(-3))).toBe("3d overdue");
      expect(getDeadlineColor(inDays(-1))).toBe("text-status-error");
    });
  });
});

describe("getResponseTimeLeft / getResponseTimeColor", () => {
  // Pin "now" to a deterministic instant so the math is verifiable.
  const NOW = new Date("2026-05-03T12:00:00Z");
  // Helper: a `createdAt` such that the response window cuts off at NOW + offset.
  const createdAtCutoff = (msFromNow: number): string =>
    new Date(NOW.getTime() - 24 * 60 * 60 * 1000 + msFromNow).toISOString();

  it("formats hours-remaining when more than 1h is left", () => {
    expect(
      getResponseTimeLeft(createdAtCutoff(5 * 60 * 60 * 1000), 24, NOW)
    ).toBe("Designer has 5h left");
  });

  it("formats minutes-remaining when less than 1h is left", () => {
    expect(getResponseTimeLeft(createdAtCutoff(45 * 60 * 1000), 24, NOW)).toBe(
      "Designer has 45m left"
    );
  });

  it("returns expired text when the cutoff has passed", () => {
    expect(getResponseTimeLeft(createdAtCutoff(-60 * 1000), 24, NOW)).toBe(
      "Response window expired"
    );
  });

  it("expired exactly at cutoff (boundary)", () => {
    expect(getResponseTimeLeft(createdAtCutoff(0), 24, NOW)).toBe(
      "Response window expired"
    );
  });

  it("uses a custom window length when supplied", () => {
    // 12-hour window, 6 hours remaining
    const created = new Date(NOW.getTime() - 6 * 60 * 60 * 1000).toISOString();
    expect(getResponseTimeLeft(created, 12, NOW)).toBe("Designer has 6h left");
  });

  it("color escalates as the window narrows", () => {
    // > 1h: muted
    expect(
      getResponseTimeColor(createdAtCutoff(5 * 60 * 60 * 1000), 24, NOW)
    ).toBe("text-muted-foreground");
    // <= 1h, > 0: warning
    expect(getResponseTimeColor(createdAtCutoff(30 * 60 * 1000), 24, NOW)).toBe(
      "text-status-warning-fg"
    );
    // <= 0: error
    expect(getResponseTimeColor(createdAtCutoff(-60 * 1000), 24, NOW)).toBe(
      "text-status-error-fg"
    );
  });
});

describe("getStatusConfig", () => {
  it("falls back to the raw status and a neutral tone for unknown statuses", () => {
    const cfg = getStatusConfig("teleporting");
    expect(cfg.label).toBe("teleporting");
    expect(cfg.tone).toBe("neutral");
  });

  it.each([
    ["pending", "neutral"],
    ["confirmed", "info"],
    ["fabric_ready", "info"],
    ["cutting", "info"],
    ["sewing", "info"],
    ["finishing", "info"],
    ["ready", "success"],
    ["delivered", "success"],
    ["cancelled", "error"],
    ["declined", "error"],
    ["paused", "warning"],
  ])("tags %s orders with the %s tone", (status, tone) => {
    expect(getStatusConfig(status).tone).toBe(tone);
  });
});

describe("getReviewDeadlineLabel", () => {
  const NOW = new Date("2026-05-03T12:00:00Z");

  it("returns null when deliveredAt is null (order not yet delivered)", () => {
    expect(getReviewDeadlineLabel(null, 7, NOW)).toBeNull();
  });

  it("formats the deadline as `Review by Tue 12 May` mid-window", () => {
    // Delivered 2 days ago, 7-day window → cutoff 5 days from now (Fri 8 May).
    const delivered = new Date(
      NOW.getTime() - 2 * 24 * 60 * 60 * 1000
    ).toISOString();
    expect(getReviewDeadlineLabel(delivered, 7, NOW)).toMatch(/^Review by /);
  });

  it("returns the closed sentinel past the cutoff", () => {
    // Delivered 8 days ago - window of 7 days has elapsed.
    const delivered = new Date(
      NOW.getTime() - 8 * 24 * 60 * 60 * 1000
    ).toISOString();
    expect(getReviewDeadlineLabel(delivered, 7, NOW)).toBe(
      "Review window closed"
    );
  });

  it("respects a custom window length", () => {
    // 3-day window, delivered 4 days ago → closed.
    const delivered = new Date(
      NOW.getTime() - 4 * 24 * 60 * 60 * 1000
    ).toISOString();
    expect(getReviewDeadlineLabel(delivered, 3, NOW)).toBe(
      "Review window closed"
    );

    // 14-day window, same delivery → still open.
    expect(getReviewDeadlineLabel(delivered, 14, NOW)).toMatch(/^Review by /);
  });

  it("at the boundary - equal to cutoff is closed (exclusive)", () => {
    const delivered = new Date(
      NOW.getTime() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();
    expect(getReviewDeadlineLabel(delivered, 7, NOW)).toBe(
      "Review window closed"
    );
  });
});

describe("nextOrderStep", () => {
  const steps = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("starts at the first stage of a confirmed order", () => {
    expect(nextOrderStep(steps, null, "confirmed")).toEqual({ id: "a" });
  });

  it("moves to the stage after the current one", () => {
    expect(nextOrderStep(steps, "a", "fabric_ready")).toEqual({ id: "b" });
  });

  it("has nothing after the last stage or outside production", () => {
    expect(nextOrderStep(steps, "c", "ready")).toBeNull();
    expect(nextOrderStep(steps, "a", "paused")).toBeNull();
  });
});

describe("startOptions", () => {
  it("offers every production stage while the order is confirmed", () => {
    expect(startOptions([], "confirmed").map((o) => o.key)).toEqual([
      "fabric_ready",
      "cutting",
      "sewing",
      "finishing",
      "ready",
    ]);
  });

  it("offers the order's own stages with their status", () => {
    expect(
      startOptions([{ id: "s3", name: "Sew", mapsTo: "sewing" }], "confirmed")
    ).toEqual([{ key: "s3", label: "Sew", status: "sewing", stepId: "s3" }]);
  });

  it("offers nothing once production has started", () => {
    expect(startOptions([], "cutting")).toEqual([]);
  });
});

describe("skippedStages", () => {
  it("takes the stages the latest production start skipped", () => {
    expect(
      skippedStages([
        { fromStatus: "pending", skipped: [] },
        { fromStatus: "confirmed", skipped: ["fabric_ready", "cutting"] },
        { fromStatus: "sewing", skipped: [] },
      ])
    ).toEqual(["fabric_ready", "cutting"]);
    expect(skippedStages([{ fromStatus: "pending" }])).toEqual([]);
  });
});

describe("stageName", () => {
  const steps = [{ id: "s1", name: "Bead" }];

  it("names the order's own stage, Nidlo's stage, or nothing for the whole order", () => {
    expect(stageName({ stepId: "s1" }, steps)).toBe("Bead");
    expect(stageName({ stage: "fabric_ready" }, steps)).toBe("Fabric Ready");
    expect(stageName({}, steps)).toBeNull();
  });
});
