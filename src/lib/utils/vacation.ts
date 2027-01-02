/** "12 Jan" for an API date such as "2027-01-12". */
export function dayAndMonth(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

/** What clients read while a designer or atelier is on vacation. */
export function backOnLabel(backOn: string): string {
  return `Back on ${dayAndMonth(backOn)}`;
}
