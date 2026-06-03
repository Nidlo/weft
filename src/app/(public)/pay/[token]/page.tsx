import type { Metadata } from "next";

import { PayByTokenClient } from "./pay-by-token-client";
import {
  buildPaymentLinkShare,
  fetchPaymentLinkMeta,
} from "./payment-link-meta";

interface Props {
  params: Promise<{ token: string }>;
}

/**
 * Server Component for /pay/[token]. Exists for one reason: emit
 * route-specific Open Graph + Twitter card tags so a shared link looks
 * concrete in WhatsApp / Telegram / SMS instead of falling back to the
 * generic Nidlo marketing card. The actual interactive surface is the
 * sibling client component which fetches the same link over Apollo.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const link = await fetchPaymentLinkMeta(token);
  const { title, description } = buildPaymentLinkShare(link);

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      siteName: "Nidlo",
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default function PayByTokenPage({ params }: Props) {
  return <PayByTokenClient params={params} />;
}
