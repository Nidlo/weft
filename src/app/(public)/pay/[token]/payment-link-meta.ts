import "server-only";

import { cache } from "react";

import { GraphQLTransportError, ssrGraphQL } from "@/lib/graphql/ssr-fetch";

import type { PaymentLinkShareInput } from "./payment-link-share";

export { buildPaymentLinkShare } from "./payment-link-share";

/**
 * Server-only fetch for the bits we need to build the /pay/{token}
 * Open Graph / Twitter card title and description. Returns null when
 * the link doesn't exist OR the transport fails. Failures must never
 * crash generateMetadata; the client component below still surfaces
 * the real error to the user.
 *
 * The query is intentionally minimal (no breakdown, no statusLabel)
 * so the SSR fetch is a separate small request, not a duplicate of the
 * full one the client component fires.
 */
const PAYMENT_LINK_META_QUERY = `
  query PaymentLinkMeta($token: String!) {
    paymentLinkByToken(token: $token) {
      label
      totalChargedPesewas
      designerDisplayName
      status
    }
  }
`;

interface PaymentLinkMetaPayload {
  paymentLinkByToken: PaymentLinkShareInput | null;
}

export const fetchPaymentLinkMeta = cache(
  async (token: string): Promise<PaymentLinkShareInput | null> => {
    if (!token || token.length > 100) return null;
    try {
      const data = await ssrGraphQL<PaymentLinkMetaPayload>(
        PAYMENT_LINK_META_QUERY,
        { token }
      );
      return data.paymentLinkByToken ?? null;
    } catch (err) {
      if (err instanceof GraphQLTransportError) {
        return null;
      }
      throw err;
    }
  }
);
