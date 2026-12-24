/** Where to go once onboarding is done. Only known in-app steps are honoured. */
export function nextAfterOnboarding(search: string): string {
  const next = new URLSearchParams(search).get("next");
  return next === "/ateliers/new" ? next : "/dashboard";
}
