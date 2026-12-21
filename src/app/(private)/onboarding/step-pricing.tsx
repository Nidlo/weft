"use client";

import { Coins, Lightbulb } from "lucide-react";

import { useOnboardingStore } from "@/lib/stores/onboarding";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { GlassCard } from "@/components/ui/glass-card";

const PRICE_INVERTED = "Minimum can't be higher than maximum.";

export function StepPricing() {
  const { pricingMin, pricingMax, setField } = useOnboardingStore();

  const formatCurrency = (value: string) => {
    const num = parseInt(value);
    if (isNaN(num)) return "";
    return `GHS ${num.toLocaleString()}`;
  };

  const minNum = pricingMin ? parseInt(pricingMin) : null;
  const maxNum = pricingMax ? parseInt(pricingMax) : null;
  const isInverted = minNum !== null && maxNum !== null && minNum > maxNum;

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <Coins className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-h4 font-semibold tracking-tight">
            What&apos;s your typical price range?
          </h2>
          <p className="text-muted-foreground text-p1 mt-1">
            Optional. Helps clients filter by budget - you can negotiate per
            order, and update this anytime.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-2">
          <Field
            htmlFor="pricingMin"
            label="Minimum (GHS)"
            error={isInverted ? PRICE_INVERTED : undefined}
          >
            <Input
              type="number"
              inputMode="decimal"
              placeholder="50"
              value={pricingMin}
              onChange={(e) => setField("pricingMin", e.target.value)}
              min={0}
              className="h-11 font-medium tabular-nums"
            />
          </Field>
          {/* Reserve a fixed-height line for the formatted preview so the
              Min and Max columns are always the same height. Without this,
              filling only one input would make that column taller and pull
              the other column's input visually below the row line. */}
          <p className="text-muted-foreground text-p2 min-h-4">
            {pricingMin ? formatCurrency(pricingMin) : ""}
          </p>
        </div>

        {/* Vertical connector aligned with the input row on >=sm. The
            `sm:mt-7` accounts for label height (text-sm ~20px) plus the
            `space-y-2` gap (8px) inside each input column. */}
        <div
          className="via-copper/60 hidden h-px w-full bg-linear-to-r from-transparent to-transparent sm:mt-7 sm:block sm:h-11 sm:w-12 sm:bg-linear-to-b"
          aria-hidden
        />

        <div className="space-y-2">
          <Field htmlFor="pricingMax" label="Maximum (GHS)">
            <Input
              type="number"
              inputMode="decimal"
              placeholder="500"
              value={pricingMax}
              onChange={(e) => setField("pricingMax", e.target.value)}
              min={0}
              aria-invalid={isInverted || undefined}
              aria-describedby={isInverted ? "pricingMin-error" : undefined}
              className="h-11 font-medium tabular-nums"
            />
          </Field>
          <p className="text-muted-foreground text-p2 min-h-4">
            {pricingMax ? formatCurrency(pricingMax) : ""}
          </p>
        </div>
      </div>

      <GlassCard variant="ghost" className="p-5">
        <div className="flex items-start gap-3">
          <Lightbulb
            className="text-copper mt-0.5 size-4 shrink-0"
            aria-hidden
          />
          <div>
            <p className="text-p1 font-medium">Pricing tips</p>
            <ul className="text-muted-foreground marker:text-copper text-p1 mt-2 list-disc space-y-1 pl-4">
              <li>Set ranges based on your experience and material costs</li>
              <li>You can negotiate individual prices with each client</li>
              <li>Designers with public ranges get 2× more inquiries</li>
            </ul>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
