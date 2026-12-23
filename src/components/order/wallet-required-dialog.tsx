"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Wallet } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface WalletRequiredDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Shown when a designer tries to issue a payment link without a payout
// wallet on file. Routes them to /earnings, which mounts the
// PayoutAccountManager. The previous /profile/payout-accounts target
// 404'd because that page does not exist.
export function WalletRequiredDialog({
  open,
  onOpenChange,
}: WalletRequiredDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="bg-status-warning-soft text-status-warning-fg mb-3 flex size-10 items-center justify-center rounded-xl">
            <AlertTriangle className="size-5" aria-hidden />
          </div>
          <DialogTitle>Add a payout wallet first</DialogTitle>
          <DialogDescription>
            We route client payments straight through to your MoMo - so we need
            to know which number to send the money to before you can share a
            payment link.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Not now
          </Button>
          <Button size="lg" asChild>
            <Link href="/earnings">
              <Wallet className="size-4" aria-hidden />
              Add wallet
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
