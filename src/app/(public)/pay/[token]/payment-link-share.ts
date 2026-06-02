import { formatPesewasShort } from "@/lib/utils/order";

export interface PaymentLinkShareInput {
  label: string;
  totalChargedPesewas: number;
  designerDisplayName: string | null;
  status: string;
}

/**
 * Compose the share-card title + description for a `/pay/{token}` link.
 * Pure: no server-only deps, so the unit test can import it directly
 * without Next.js' Server-Component-only guards getting in the way.
 * Falls back to a neutral default when the link is missing, no longer
 * payable, or the SSR fetch failed.
 */
export function buildPaymentLinkShare(link: PaymentLinkShareInput | null): {
  title: string;
  description: string;
} {
  if (link === null) {
    return {
      title: "Pay your designer on Nidlo",
      description: "Secure mobile money or card checkout.",
    };
  }

  if (link.status === "used") {
    return {
      title: "This Nidlo payment link has already been paid",
      description:
        "Ask the designer for a fresh link if you still need to pay.",
    };
  }

  if (link.status === "revoked") {
    return {
      title: "This Nidlo payment link was revoked",
      description: "The designer revoked it. Ask them for a fresh one.",
    };
  }

  const total = formatPesewasShort(link.totalChargedPesewas);
  const who = link.designerDisplayName ?? "your designer";
  return {
    title: `Pay ${total} to ${who} on Nidlo`,
    description: `${link.label}. Mobile money or card. Money routes straight to ${who}, Nidlo never holds it.`,
  };
}
