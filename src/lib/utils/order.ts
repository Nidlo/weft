export type OrderStatusKey =
  | "pending"
  | "confirmed"
  | "fabric_ready"
  | "cutting"
  | "sewing"
  | "finishing"
  | "ready"
  | "delivered"
  | "cancelled"
  | "declined"
  | "paused";

/**
 * Statuses where the order can be parked back into a Blueprint Draft.
 * Limited to before any fabric cut so the work hasn't begun yet on
 * THIS order's measurements.
 */
export const PAUSABLE_STATUSES: OrderStatusKey[] = [
  "confirmed",
  "fabric_ready",
];

export function isPausableStatus(status: string | null | undefined): boolean {
  return (
    status != null && (PAUSABLE_STATUSES as readonly string[]).includes(status)
  );
}

/** Statuses at which either side may still offer a new price or deadline. */
const NEGOTIABLE_STATUSES: OrderStatusKey[] = [
  "pending",
  "confirmed",
  "fabric_ready",
  "cutting",
  "sewing",
  "finishing",
  "ready",
];

export function isNegotiableStatus(status: string): boolean {
  return (NEGOTIABLE_STATUSES as readonly string[]).includes(status);
}

export type OrderStatusTone =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "error";

export const ORDER_STATUS_CONFIG: Record<
  OrderStatusKey,
  { label: string; tone: OrderStatusTone }
> = {
  // Semantic statuses - mapped to the design system tag tones.
  pending: {
    label: "Pending",
    tone: "neutral",
  },
  confirmed: {
    label: "Confirmed",
    tone: "info",
  },
  ready: {
    label: "Ready",
    tone: "success",
  },
  delivered: {
    label: "Delivered",
    tone: "success",
  },
  cancelled: {
    label: "Cancelled",
    tone: "error",
  },
  declined: {
    label: "Declined",
    tone: "error",
  },
  paused: {
    label: "Paused",
    tone: "warning",
  },
  // Production stages share the info tone; the progress bar and the order
  // timeline carry the sense of progression instead of per-stage hues.
  fabric_ready: {
    label: "Fabric Ready",
    tone: "info",
  },
  cutting: {
    label: "Cutting",
    tone: "info",
  },
  sewing: {
    label: "Sewing",
    tone: "info",
  },
  finishing: {
    label: "Finishing",
    tone: "info",
  },
};

export const PRODUCTION_STAGES: OrderStatusKey[] = [
  "confirmed",
  "fabric_ready",
  "cutting",
  "sewing",
  "finishing",
  "ready",
  "delivered",
];

export const ACTIVE_STATUSES = [
  "pending",
  "confirmed",
  "fabric_ready",
  "cutting",
  "sewing",
  "finishing",
  "ready",
];

/**
 * Truly terminal statuses - the order has ended one way or another.
 */
export const TERMINAL_STATUSES: OrderStatusKey[] = [
  "delivered",
  "cancelled",
  "declined",
];

export function isTerminalStatus(status: string | null | undefined): boolean {
  return (
    status != null && (TERMINAL_STATUSES as readonly string[]).includes(status)
  );
}

/**
 * Statuses where the DESIGNER is done with their part of the work.
 * `ready` is the designer's completion point - the garment is finished
 * and the only thing left is the client confirming receipt (or the
 * designer confirming themselves for walk-in orders without a linked
 * client). The deadline clock should stop here for display purposes
 * because the designer cannot do anything more to influence it.
 *
 * Wider than TERMINAL_STATUSES: terminal is the order's end, designer-
 * complete is the designer's end.
 */
export const DESIGNER_COMPLETE_STATUSES: OrderStatusKey[] = [
  "ready",
  ...TERMINAL_STATUSES,
];

export function isDesignerComplete(status: string | null | undefined): boolean {
  return (
    status != null &&
    (DESIGNER_COMPLETE_STATUSES as readonly string[]).includes(status)
  );
}

/**
 * The order reference both sides see, e.g. NID-3F9A2C1B. Taken from the
 * random end of the id so two orders created together don't share it.
 */
export function orderReference(id: string): string {
  return `NID-${id.slice(-8).toUpperCase()}`;
}

export function getStatusConfig(status: string) {
  return (
    ORDER_STATUS_CONFIG[status as OrderStatusKey] ?? {
      label: status,
      tone: "neutral" as OrderStatusTone,
    }
  );
}

export function formatPesewas(pesewas: number): string {
  return `GHS ${(pesewas / 100).toFixed(2)}`;
}

/**
 * Compact rendering for cards / hero / list surfaces - drops trailing zeros,
 * uses thousands separator. e.g. 150_000 → "GHS 1,500", 12_345 → "GHS 123.45".
 */
export function formatPesewasShort(pesewas: number): string {
  const ghs = pesewas / 100;
  return `GHS ${ghs.toLocaleString("en-GH", {
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Bare-number rendering for contexts that already supply their own currency
 * prefix (e.g. JSON-LD price strings: `"GHS 100.00 - GHS 500.00"`). Always
 * two decimals. Use over `formatPesewas` only when the surrounding template
 * needs to omit `GHS `.
 */
export function pesewasToGhs(pesewas: number): string {
  return (pesewas / 100).toFixed(2);
}

export function getDeadlineColor(
  deadline: string,
  status?: string | null
): string {
  // The clock stops once the designer is done with their part of the
  // work (ready, delivered, cancelled, declined). For `ready` the
  // garment is finished and only the client's confirmation is missing,
  // so penalising the designer with red "overdue" styling for a delay
  // they can't influence is wrong.
  if (isDesignerComplete(status)) return "text-muted-foreground";

  const days = Math.ceil(
    (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (days < 0) return "text-status-error";
  if (days < 7) return "text-status-error-fg";
  if (days < 14) return "text-status-warning-fg";
  return "text-muted-foreground";
}

export function getDaysUntilDeadline(
  deadline: string,
  status?: string | null
): string {
  // Suppress the countdown label entirely once the designer is done.
  // Callers render their own contextual cue (e.g. "Awaiting client
  // confirmation" on `ready`, or the status badge itself on terminal
  // statuses) instead of an "Nd overdue" countdown.
  if (isDesignerComplete(status)) return "";

  const days = Math.ceil(
    (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days}d left`;
}

/**
 * Designer-response window for newly-placed pending orders. After this
 * elapses without a designer response, BE-NIDLO-ORDER-09 auto-cancels the
 * order. Keep in sync with the backend constant. (FE-NIDLO-ORDER-02)
 */
export const ORDER_RESPONSE_WINDOW_HOURS = 24;

/**
 * Human-friendly remaining-time string for the pending-order response
 * window. Returns:
 *   - "Designer has 23h left" when >= 1h
 *   - "Designer has 45m left" when < 1h but > 0
 *   - "Response window expired" when past the cutoff
 *
 * Pure helper - caller is responsible for ticking the clock (re-render
 * via setInterval). Returning a string keeps the call site declarative.
 */
export function getResponseTimeLeft(
  createdAt: string,
  windowHours: number = ORDER_RESPONSE_WINDOW_HOURS,
  now: Date = new Date()
): string {
  const created = new Date(createdAt).getTime();
  const cutoff = created + windowHours * 60 * 60 * 1000;
  const remainingMs = cutoff - now.getTime();

  if (remainingMs <= 0) return "Response window expired";

  const remainingMinutes = Math.ceil(remainingMs / (60 * 1000));
  if (remainingMinutes < 60) {
    return `Designer has ${remainingMinutes}m left`;
  }

  const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
  return `Designer has ${remainingHours}h left`;
}

/**
 * Severity tone for the response-window pill - green when fresh, amber
 * mid-window, red close to expiry / past it.
 */
export function getResponseTimeColor(
  createdAt: string,
  windowHours: number = ORDER_RESPONSE_WINDOW_HOURS,
  now: Date = new Date()
): string {
  const created = new Date(createdAt).getTime();
  const cutoff = created + windowHours * 60 * 60 * 1000;
  const remainingMs = cutoff - now.getTime();
  const oneHour = 60 * 60 * 1000;

  if (remainingMs <= 0) return "text-status-error-fg";
  if (remainingMs <= oneHour) return "text-status-warning-fg";
  return "text-muted-foreground";
}

/**
 * Post-delivery review window. Surface this on order detail so a client
 * who just received their garment knows when they can leave feedback.
 * Default 7 days mirrors XLent's pattern; canonical value will land via
 * BE-NIDLO-REVIEW-01 → swap this constant for the server value.
 * (FE-NIDLO-REVIEW-05)
 */
export const REVIEW_WINDOW_DAYS = 7;

/**
 * Human-friendly review deadline label like "Review by Tue 7 May" while
 * the window is open, or "Review window closed" past the cutoff. Returns
 * null when the order has no `deliveredAt` (i.e., not yet delivered).
 */
export function getReviewDeadlineLabel(
  deliveredAt: string | null,
  windowDays: number = REVIEW_WINDOW_DAYS,
  now: Date = new Date()
): string | null {
  if (!deliveredAt) return null;

  const delivered = new Date(deliveredAt).getTime();
  const cutoff = new Date(delivered + windowDays * 24 * 60 * 60 * 1000);

  if (now.getTime() >= cutoff.getTime()) {
    return "Review window closed";
  }

  // Same `Tue 7 May` shape used elsewhere in the FE for consistency.
  const formatted = cutoff.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `Review by ${formatted}`;
}

/** The production statuses a custom stage can count as, in order. */
export const STEP_STATUSES: OrderStatusKey[] = [
  "fabric_ready",
  "cutting",
  "sewing",
  "finishing",
  "ready",
];

/**
 * For an order on its own stages, the stage the designer moves to next:
 * the first stage while the order is confirmed, else the one after the
 * current stage. Null at the last stage or outside production.
 */
export function nextOrderStep<T extends { id: string }>(
  steps: T[],
  currentStepId: string | null | undefined,
  status: string
): T | null {
  if (status === "confirmed" && !currentStepId) return steps[0] ?? null;
  if (!(STEP_STATUSES as string[]).includes(status)) return null;
  const index = steps.findIndex((step) => step.id === currentStepId);
  return index >= 0 ? (steps[index + 1] ?? null) : null;
}

/** A stage production can start at: a status on Nidlo's stages, or one of the order's own. */
export interface StartOption {
  key: string;
  label: string;
  status: string;
  stepId?: string;
}

/** An order's production stages: its own, else Nidlo's. */
export function stageOptions(
  steps: { id: string; name: string; mapsTo: string }[]
): StartOption[] {
  if (steps.length > 0) {
    return steps.map((step) => ({
      key: step.id,
      label: step.name,
      status: step.mapsTo,
      stepId: step.id,
    }));
  }
  return STEP_STATUSES.map((stage) => ({
    key: stage,
    label: getStatusConfig(stage).label,
    status: stage,
  }));
}

/**
 * Where a confirmed order's production may start: any of its stages.
 * Empty once production started.
 */
export function startOptions(
  steps: { id: string; name: string; mapsTo: string }[],
  status: string
): StartOption[] {
  return status === "confirmed" ? stageOptions(steps) : [];
}

/** The name of the stage an assignment covers, or null for the whole order. */
export function stageName(
  assignment: { stepId?: string | null; stage?: string | null },
  steps: { id: string; name: string }[]
): string | null {
  if (assignment.stepId) {
    return steps.find((step) => step.id === assignment.stepId)?.name ?? null;
  }
  return assignment.stage ? getStatusConfig(assignment.stage).label : null;
}

/**
 * The stages the latest production start jumped over, as progress-bar
 * keys: status values on Nidlo's stages, step ids on the order's own.
 */
export function skippedStages(
  updates: { fromStatus: string; skipped?: string[] }[]
): string[] {
  const start = [...updates]
    .reverse()
    .find((update) => update.fromStatus === "confirmed");
  return start?.skipped ?? [];
}
