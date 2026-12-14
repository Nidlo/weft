"use client";

import { useMutation } from "@apollo/client/react";
import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LOG_MANUAL_WHATSAPP_SEND } from "@/lib/graphql/mutations/order";
import { getStatusConfig, orderReference } from "@/lib/utils/order";
import { buildWhatsAppDirectUrl } from "@/lib/utils/share-link";

interface Props {
  order: {
    id: string;
    status: string;
    clientWhatsappNumber?: string | null;
    clientDisplayName: string | null;
    client?: { firstName: string | null } | null;
  };
}

/**
 * Opens the designer's own WhatsApp with an order update typed in for the
 * client. Shown only when the API hands the designer a number, which it
 * does only when the client allows WhatsApp order updates.
 */
export function WhatsappUpdateButton({ order }: Props) {
  const [logSend] = useMutation(LOG_MANUAL_WHATSAPP_SEND);

  const firstName =
    order.client?.firstName?.trim() ||
    order.clientDisplayName?.trim().split(/\s+/)[0] ||
    "";
  const greeting = firstName ? `Hi ${firstName}` : "Hi there";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const text = `${greeting}, your Nidlo order ${orderReference(order.id)} is now ${getStatusConfig(order.status).label}. Track it here: ${origin}/orders/${order.id}`;
  const href = buildWhatsAppDirectUrl(order.clientWhatsappNumber ?? "", text);

  if (!href) return null;

  return (
    <Button variant="luxe-outline" size="lg" className="gap-1.5" asChild>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          logSend({ variables: { orderId: order.id } }).catch(() => {});
        }}
      >
        <MessageCircle className="h-4 w-4" aria-hidden />
        Send update on WhatsApp
      </a>
    </Button>
  );
}
