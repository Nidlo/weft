/**
 * Mask the local part of an email address for display on the OTP verify
 * screen. Keeps the first character + the domain visible so the user
 * recognises the address without leaking the full local-part to a
 * shoulder-surfer.
 *
 * Examples:
 *   "ama@example.com"           -> "a***@example.com"
 *   "kwame.mensah@example.com"  -> "k***@example.com"
 *   "x@y.z"                     -> "x@y.z"   (already minimal)
 *   ""                          -> ""
 */
export function maskEmail(email: string): string {
  if (!email) return "";

  const at = email.indexOf("@");
  if (at < 1) return email;

  const local = email.slice(0, at);
  const domain = email.slice(at);
  if (local.length <= 1) return email;

  return local.slice(0, 1) + "***" + domain;
}
