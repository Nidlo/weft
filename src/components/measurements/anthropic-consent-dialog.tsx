"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface AnthropicConsentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: () => Promise<void> | void;
  onDecline?: () => void;
  saving?: boolean;
}

/**
 * Consent gate for the body-scan measurement-validation pass. When the
 * user opts in, the photo is sent to our AI partner to sanity-check the
 * measurements our own pipeline extracted. The user-facing copy stays
 * vendor-neutral on purpose; the privacy policy is the place that names
 * the third parties involved.
 */
export function AnthropicConsentDialog({
  open,
  onOpenChange,
  onAccept,
  onDecline,
  saving = false,
}: AnthropicConsentDialogProps) {
  const [agreed, setAgreed] = useState(false);

  const handleAccept = async () => {
    if (!agreed) return;
    await onAccept();
  };

  const handleDecline = () => {
    setAgreed(false);
    // Report the decision before closing, so a caller can tell "no thanks"
    // apart from simply closing the dialog.
    onDecline?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="bg-status-info-soft mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
            <ShieldCheck className="text-status-info size-6" aria-hidden />
          </div>
          <DialogTitle className="text-center">
            Use AI to double-check your measurements?
          </DialogTitle>
          <DialogDescription className="text-center">
            With your permission, we&apos;ll send your front photo to our AI
            assistant for a quick second look. It&apos;s used once for this
            check and is not kept or used to train any model.
          </DialogDescription>
        </DialogHeader>

        <div className="text-p1 space-y-3 py-2">
          <ul className="text-muted-foreground list-inside list-disc space-y-1.5">
            <li>Used only for this measurement check. No ads. No resale.</li>
            <li>You can switch this off any time in Settings.</li>
            <li>
              Style suggestions on your profile use only your saved measurements
              and interests, never your photo.
            </li>
          </ul>

          <div className="bg-muted/40 flex items-start gap-3 rounded-xl border p-3">
            <Checkbox
              id="ai-consent"
              checked={agreed}
              onCheckedChange={(v) => setAgreed(v === true)}
              className="mt-0.5"
            />
            <Label
              htmlFor="ai-consent"
              className="text-p2 block leading-relaxed font-normal"
            >
              I&apos;m happy for Nidlo to use this single photo with our AI
              assistant for measurement checking. I&apos;ve read the{" "}
              <a
                href="/privacy"
                className="focus-visible:ring-ring rounded-sm underline outline-none focus-visible:ring-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                privacy policy
              </a>
              .
            </Label>
          </div>
        </div>

        <DialogFooter className="gap-3 sm:gap-3">
          <Button
            variant="outline"
            size="lg"
            onClick={handleDecline}
            disabled={saving}
          >
            No thanks
          </Button>
          <Button
            size="lg"
            onClick={handleAccept}
            disabled={!agreed}
            loading={saving}
            loadingLabel="Saving..."
          >
            Accept and continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
