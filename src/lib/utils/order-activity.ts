import type { GqlOrderActivityEntry } from "@/types/graphql";
import { formatPesewas } from "@/lib/utils/order";

function money(value: string | null): string {
  return value === null || value === "" ? "none" : formatPesewas(Number(value));
}

function budget(value: string | null): string {
  if (value === null) return "none";
  const [min, max] = value.split(", ");
  if (!min && !max) return "none";
  return `${money(min || null)} - ${money(max || null)}`;
}

function day(value: string | null): string {
  if (!value) return "none";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function plain(value: string | null): string {
  return value === null || value === "" ? "none" : value;
}

function change(
  label: string,
  entry: GqlOrderActivityEntry,
  format: (value: string | null) => string
): string {
  if (entry.hidden) return `${label} changed`;
  return `${label} changed: ${format(entry.before)} → ${format(entry.after)}`;
}

/** The sentence an order timeline entry shows, without who or when. */
export function describeActivity(entry: GqlOrderActivityEntry): string {
  const subject = entry.subject;
  switch (entry.kind) {
    case "stage_moved":
      return entry.before
        ? `Stage changed: ${entry.before} → ${entry.after}`
        : `Moved to ${entry.after}`;
    case "check_in":
      return `Check-in sent on ${subject}`;
    case "approval":
      return `Check-in approved on ${subject}`;
    case "change_request":
      return `Changes requested on ${subject}`;
    case "assigned":
      return entry.after
        ? `Assigned ${subject} to ${entry.after}`
        : `Assigned ${subject}`;
    case "released":
      return `${subject} came off the order`;
    case "handed_off":
      return `${entry.before ?? "Work"} handed to ${subject}`;
    case "blueprint_edited":
    case "client_changed":
      return change(subject ?? "Order", entry, plain);
    case "price_changed":
      return change("Price", entry, money);
    case "budget_changed":
      return change("Budget", entry, budget);
    case "deadline_changed":
      return change("Deadline", entry, day);
    case "start_changed":
      return change("Start date", entry, day);
    case "item_added":
    case "item_removed": {
      const added = entry.kind === "item_added";
      const what = subject ?? "an item";
      const line = added
        ? `Added ${what} to the cost book`
        : `Removed ${what} from the cost book`;
      return entry.after ? `${line}: ${money(entry.after)}` : line;
    }
    case "item_purchased":
      return `Marked ${subject ?? "an item"} as ${entry.after === "true" ? "bought" : "not bought"}`;
    case "call_logged":
      return "Logged a call";
    default:
      return "Order changed";
  }
}
