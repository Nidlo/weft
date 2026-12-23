"use client";

import { useState } from "react";
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  MessageCircle,
  Phone,
  XCircle,
} from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { useRevokePaymentLink } from "@/lib/hooks/use-orders";
import { formatPesewasShort } from "@/lib/utils/order";
import {
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
} from "@/lib/utils/share-link";
import { cn } from "@/lib/utils";
import type { GqlPaymentLink, PaymentLinkStatusValue } from "@/types/graphql";

interface IssuedPaymentLinksProps {
  orderId: string;
  links: GqlPaymentLink[];
}

// Designer-facing list of all payment links issued for the order.
// Shows status, lets the designer copy the URL or revoke an active link.
export function IssuedPaymentLinks({
  orderId,
  links,
}: IssuedPaymentLinksProps) {
  if (links.length === 0) return null;

  return (
    <GlassCard
      variant="solid"
      className="p-5"
      data-testid="issued-payment-links"
    >
      <div className="text-copper text-p2 flex items-center gap-2 font-semibold tracking-[0.18em] uppercase">
        <Link2 className="size-3.5" aria-hidden />
        Payment links you have issued
      </div>
      <ul className="mt-4 space-y-2">
        {links.map((link) => (
          <IssuedLinkRow key={link.id} orderId={orderId} link={link} />
        ))}
      </ul>
    </GlassCard>
  );
}

function IssuedLinkRow({
  orderId,
  link,
}: {
  orderId: string;
  link: GqlPaymentLink;
}) {
  const { revokePaymentLink, loading } = useRevokePaymentLink(orderId);
  const [copied, setCopied] = useState(false);
  const tone = statusTone(link.status);

  const onCopy = async (): Promise<void> => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/pay/${link.token}`
        : `/pay/${link.token}`;
    try {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API blocked in iframes / older browsers - graceful fail.
    }
  };

  const onRevoke = async (): Promise<void> => {
    if (
      !window.confirm(
        "Revoke this link? Anyone who has it will see a 'no longer valid' message."
      )
    ) {
      return;
    }
    await revokePaymentLink(link.id);
  };

  return (
    <li
      className={cn(
        "ring-border flex flex-col gap-2 rounded-xl p-3 ring-1 sm:flex-row sm:items-center sm:justify-between"
      )}
      data-testid={`payment-link-${link.id}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1",
            tone === "active" && "bg-copper/10 text-copper ring-copper/20",
            tone === "paid" &&
              "bg-status-success-soft text-status-success ring-status-success/20",
            tone === "revoked" &&
              "bg-secondary text-muted-foreground ring-border"
          )}
        >
          <StatusIcon status={link.status} />
        </span>
        <div className="min-w-0">
          <p className="text-display text-p1 truncate font-semibold tracking-tight">
            {link.label}
          </p>
          <p className="text-muted-foreground text-p2 tabular-nums">
            {formatPesewasShort(link.amountPesewas)} · {link.statusLabel}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {link.status === "active" && (
          <>
            <Button
              className="relative after:absolute after:-inset-1.5"
              size="sm"
              variant="outline"
              onClick={onCopy}
              aria-label="Copy payment link"
            >
              {copied ? (
                <>
                  <Check className="size-3.5" aria-hidden /> Copied
                </>
              ) : (
                <>
                  <Copy className="size-3.5" aria-hidden /> Copy link
                </>
              )}
            </Button>
            <Button
              className="relative after:absolute after:-inset-1.5"
              size="sm"
              variant="ghost"
              asChild
            >
              <a
                href={buildWhatsAppShareUrl(
                  publicUrl(link.token),
                  shareMessageAmount(link)
                )}
                target="_blank"
                rel="noreferrer"
                aria-label="Share payment link on WhatsApp"
              >
                <MessageCircle className="size-3.5" aria-hidden /> WhatsApp
              </a>
            </Button>
            <Button
              className="relative after:absolute after:-inset-1.5"
              size="sm"
              variant="ghost"
              asChild
            >
              <a
                href={buildSmsShareUrl(
                  publicUrl(link.token),
                  shareMessageAmount(link)
                )}
                aria-label="Share payment link via SMS"
              >
                <Phone className="size-3.5" aria-hidden /> SMS
              </a>
            </Button>
            <Button
              className="relative after:absolute after:-inset-1.5"
              size="sm"
              variant="ghost"
              onClick={onRevoke}
              disabled={loading}
              aria-label="Revoke this payment link"
            >
              <Ban className="size-3.5" aria-hidden /> Revoke
            </Button>
          </>
        )}
        {link.status === "used" && (
          <Button
            className="relative after:absolute after:-inset-1.5"
            size="sm"
            variant="ghost"
            asChild
          >
            <a href={`/pay/${link.token}`} target="_blank" rel="noreferrer">
              <ExternalLink className="size-3.5" aria-hidden /> View
            </a>
          </Button>
        )}
      </div>
    </li>
  );
}

function publicUrl(token: string): string {
  return typeof window !== "undefined"
    ? `${window.location.origin}/pay/${token}`
    : `/pay/${token}`;
}

function shareMessageAmount(link: GqlPaymentLink): string {
  return `${link.label} - ${formatPesewasShort(link.amountPesewas)}`;
}

function statusTone(
  status: PaymentLinkStatusValue
): "active" | "paid" | "revoked" {
  switch (status) {
    case "used":
      return "paid";
    case "revoked":
      return "revoked";
    case "active":
    default:
      return "active";
  }
}

function StatusIcon({ status }: { status: PaymentLinkStatusValue }) {
  switch (status) {
    case "used":
      return <CheckCircle2 className="size-3.5" aria-hidden />;
    case "revoked":
      return <XCircle className="size-3.5" aria-hidden />;
    case "active":
    default:
      return <Link2 className="size-3.5" aria-hidden />;
  }
}
