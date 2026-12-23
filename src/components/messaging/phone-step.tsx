"use client";

import { Smartphone } from "lucide-react";

import { PhoneVerifyOptions } from "./phone-verify-options";

/** Optional onboarding step that verifies the phone and connects a chat app. */
export function PhoneStep() {
  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-xl">
          <Smartphone className="h-4 w-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-lg font-semibold tracking-tight">
            Add your phone (optional)
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Get order updates on Telegram or WhatsApp. Verifying there is free.
          </p>
        </div>
      </div>
      <PhoneVerifyOptions />
    </div>
  );
}
