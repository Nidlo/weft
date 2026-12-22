"use client";

import { useState } from "react";
import { Check, Copy, Link2, MessageCircle, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCreatePaymentLink } from "@/lib/hooks/use-orders";
import { usePayoutAccounts } from "@/lib/hooks/use-earnings";
import { WalletRequiredDialog } from "@/components/order/wallet-required-dialog";
import { formatPesewasShort } from "@/lib/utils/order";
import {
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
} from "@/lib/utils/share-link";
import { extractErrorMessage } from "@/lib/graphql/error-code";

interface SharePaymentLinkButtonProps {
  orderId: string;
  scheduleItemId?: string | null;
  fullBalance?: boolean;
  label?: string;
  size?: "sm" | "default";
}

// Designer-only "Share payment link" trigger. Issues a link via the
// mutation (which is wallet-gated server-side), then surfaces the URL
// for copy / further sharing. If the designer has no wallet on file
// we route them to setup before even hitting the mutation - faster
// feedback than waiting on a server validation error.
export function SharePaymentLinkButton({
  orderId,
  scheduleItemId = null,
  fullBalance = false,
  label,
  size = "sm",
}: SharePaymentLinkButtonProps) {
  const { accounts, loading: walletLoading } = usePayoutAccounts();
  const { createPaymentLink, loading } = useCreatePaymentLink(orderId);
  const [walletDialogOpen, setWalletDialogOpen] = useState(false);
  const [issuedUrl, setIssuedUrl] = useState<string | null>(null);
  const [issuedShareLabel, setIssuedShareLabel] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasWallet = accounts.some((a) => a.isPrimary);

  const onClick = async (): Promise<void> => {
    setErrorMessage(null);
    if (walletLoading) return;

    if (!hasWallet) {
      setWalletDialogOpen(true);
      return;
    }

    try {
      const link = await createPaymentLink({
        orderId,
        scheduleItemId: scheduleItemId ?? undefined,
        fullBalance: fullBalance || undefined,
        label: label ?? undefined,
      });
      if (link === null) return;
      const url =
        typeof window !== "undefined"
          ? `${window.location.origin}/pay/${link.token}`
          : `/pay/${link.token}`;
      setIssuedUrl(url);
      setIssuedShareLabel(
        `${link.label} - ${formatPesewasShort(link.amountPesewas)}`
      );
      // Best-effort clipboard - silent failure if blocked.
      try {
        await navigator.clipboard?.writeText(url);
        setCopied(true);
      } catch {
        /* clipboard blocked - URL still shown */
      }
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, "Couldn't create the link."));
    }
  };

  return (
    <>
      <div
        className="flex flex-col items-stretch gap-1.5"
        data-testid="share-link-button"
      >
        <Button
          className="relative after:absolute after:-inset-1.5"
          type="button"
          size={size}
          variant="outline"
          onClick={onClick}
          disabled={walletLoading}
          loading={loading}
          loadingLabel="Creating link..."
        >
          <Link2 className="size-3.5" aria-hidden />
          Share payment link
        </Button>
        {issuedUrl !== null && (
          <div className="space-y-1.5">
            <div className="bg-status-success-soft text-status-success-fg text-p2 flex items-center justify-between gap-2 rounded-lg px-3 py-2">
              <span className="truncate font-mono">{issuedUrl}</span>
              {copied ? (
                <Check className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <button
                  type="button"
                  aria-label="Copy payment link"
                  className="focus-visible:ring-ring relative shrink-0 rounded-sm outline-none after:absolute after:-inset-3 focus-visible:ring-2"
                  onClick={() => {
                    navigator.clipboard?.writeText(issuedUrl).then(
                      () => setCopied(true),
                      () => {}
                    );
                  }}
                >
                  <Copy className="size-3.5" aria-hidden />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                className="relative after:absolute after:-inset-1.5"
                size="sm"
                variant="ghost"
                asChild
              >
                <a
                  href={buildWhatsAppShareUrl(
                    issuedUrl,
                    issuedShareLabel ?? "Payment"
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
                    issuedUrl,
                    issuedShareLabel ?? "Payment"
                  )}
                  aria-label="Share payment link via SMS"
                >
                  <Phone className="size-3.5" aria-hidden /> SMS
                </a>
              </Button>
            </div>
          </div>
        )}
        {errorMessage !== null && (
          <p className="text-status-error-fg text-p2">{errorMessage}</p>
        )}
      </div>
      <WalletRequiredDialog
        open={walletDialogOpen}
        onOpenChange={setWalletDialogOpen}
      />
    </>
  );
}
