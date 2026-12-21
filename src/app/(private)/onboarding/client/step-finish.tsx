"use client";

import { Check, PartyPopper } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { GlassCard } from "@/components/ui/glass-card";
import { useClientOnboardingStore } from "@/lib/stores/client-onboarding";
import { cn } from "@/lib/utils";
import { CHIP, CHIP_OFF, CHIP_ON } from "./step-interests";

const REFERRAL_OPTIONS = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "friend", label: "A friend" },
  { value: "designer", label: "A designer" },
  { value: "search", label: "Google search" },
  { value: "other", label: "Other" },
];

export function StepFinish() {
  const { referralSource, termsAccepted, setField } =
    useClientOnboardingStore();

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <PartyPopper className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-h4 font-semibold tracking-tight">
            Almost there.
          </h2>
          <p className="text-muted-foreground text-p1 mt-1">
            One last thing - help us understand how you discovered Nidlo, and
            agree to our terms.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <p id="referral-label" className="text-p1 font-medium">
          How did you hear about us?
        </p>
        <div
          role="group"
          aria-labelledby="referral-label"
          className="flex flex-wrap gap-2"
        >
          {REFERRAL_OPTIONS.map((opt) => {
            const isActive = referralSource === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setField("referralSource", isActive ? "" : opt.value)
                }
                className={cn(CHIP, isActive ? CHIP_ON : CHIP_OFF)}
              >
                {isActive && <Check className="size-3" aria-hidden />}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <GlassCard variant="ghost" className="flex items-start gap-3 p-4">
        <Checkbox
          id="terms"
          checked={termsAccepted}
          onCheckedChange={(checked) =>
            setField("termsAccepted", checked === true)
          }
          className="mt-0.5"
        />
        <label
          htmlFor="terms"
          className="text-foreground/90 text-p1 cursor-pointer leading-relaxed"
        >
          I agree to the{" "}
          <a
            href="/terms"
            target="_blank"
            className="text-foreground focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            Terms of Service
          </a>{" "}
          and{" "}
          <a
            href="/privacy"
            target="_blank"
            className="text-foreground focus-visible:ring-ring focus-visible:ring-offset-background rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            Privacy Policy
          </a>
          .
        </label>
      </GlassCard>
    </div>
  );
}
