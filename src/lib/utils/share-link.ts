/**
 * Deep-link composers for the channels Ghanaian clients actually use.
 * WhatsApp's wa.me handles URL-encoded text out of the box; sms: lets
 * the user's default messages app fill in the recipient + body.
 *
 * Kept dumb on purpose - no fancy URL parsing, no analytics hooks.
 * The caller already has the absolute URL.
 */
export function buildWhatsAppShareUrl(
  payUrl: string,
  amountLabel: string
): string {
  const message = `${amountLabel} via Nidlo: ${payUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildSmsShareUrl(payUrl: string, amountLabel: string): string {
  const message = `${amountLabel} via Nidlo: ${payUrl}`;
  // iOS uses ?body=, Android accepts both ?body= and &body=. Empty
  // recipient + ?body keeps the user's contact picker as the natural
  // next step on both.
  return `sms:?body=${encodeURIComponent(message)}`;
}

/**
 * A wa.me link that opens a chat with one number and the text typed in.
 * Empty when the number isn't 8 to 15 digits, so callers never open a
 * malformed link.
 */
export function buildWhatsAppDirectUrl(digits: string, text: string): string {
  if (!/^\d{8,15}$/.test(digits)) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
