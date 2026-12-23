"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import { ReviewForm } from "./review-form";

type Step = "form" | "celebration";

interface ReviewPromptDialogProps {
  open: boolean;
  orderId: string;
  designerName: string;
  /** Designer's slug, threaded into the submit so the post-submit refetch hits the right designer profile cache. */
  designerSlug?: string;
  onComplete: () => void;
}

export function ReviewPromptDialog({
  open,
  orderId,
  designerName,
  designerSlug,
  onComplete,
}: ReviewPromptDialogProps) {
  const [step, setStep] = useState<Step>("form");

  const handleSuccess = () => {
    setStep("celebration");
  };

  const handleClose = () => {
    setStep("form");
    onComplete();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent showCloseButton={step !== "celebration"}>
        {step === "form" ? (
          <>
            <DialogHeader>
              <DialogTitle>Rate your experience</DialogTitle>
              <DialogDescription>
                How was your order with {designerName}?
              </DialogDescription>
            </DialogHeader>
            <ReviewForm
              orderId={orderId}
              designerSlug={designerSlug}
              onSuccess={handleSuccess}
              onSkip={handleClose}
            />
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div className="bg-status-success-soft flex size-16 items-center justify-center rounded-full">
              <CheckCircle2
                className="text-status-success size-8"
                aria-hidden
              />
            </div>
            <div>
              <h3 className="text-display text-h3 font-semibold">Thank you!</h3>
              <p className="text-muted-foreground text-p1 mt-1">
                Your review helps other clients find great designers.
              </p>
            </div>
            <Button size="lg" onClick={handleClose} className="mt-2">
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
