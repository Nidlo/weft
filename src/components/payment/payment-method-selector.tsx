"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Check, CreditCard, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaymentMethodValue } from "@/types/graphql";
import { PAYMENT_METHOD_CONFIG, isMomoMethod } from "@/lib/utils/payment";

interface PaymentMethodSelectorProps {
  onSelect: (method: PaymentMethodValue, phone?: string) => void;
  loading?: boolean;
  defaultPhone?: string;
}

const METHOD_ORDER: PaymentMethodValue[] = [
  "momo_mtn",
  "momo_vodafone",
  "momo_airteltigo",
  "card",
];

const NEXT_KEYS = ["ArrowDown", "ArrowRight"];
const PREV_KEYS = ["ArrowUp", "ArrowLeft"];

/**
 * Payment method picker: a radio group of method cards (arrow keys move the
 * choice, as with native radios), plus the Mobile Money number when a MoMo
 * method is chosen.
 */
export function PaymentMethodSelector({
  onSelect,
  loading,
  defaultPhone,
}: PaymentMethodSelectorProps) {
  const [selected, setSelected] = useState<PaymentMethodValue | null>(null);
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const needsPhone = selected && isMomoMethod(selected);
  const canProceed = selected && (!needsPhone || phone.length >= 10);
  const focusIndex = selected ? METHOD_ORDER.indexOf(selected) : 0;

  const handleProceed = () => {
    if (!selected || !canProceed) return;
    onSelect(selected, needsPhone ? phone : undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const step = NEXT_KEYS.includes(e.key)
      ? 1
      : PREV_KEYS.includes(e.key)
        ? -1
        : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = (index + step + METHOD_ORDER.length) % METHOD_ORDER.length;
    setSelected(METHOD_ORDER[next]);
    optionRefs.current[next]?.focus();
  };

  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="Payment method" className="space-y-2">
        {METHOD_ORDER.map((method, index) => {
          const config = PAYMENT_METHOD_CONFIG[method];
          const isSelected = selected === method;

          return (
            <button
              key={method}
              ref={(el) => {
                optionRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={index === focusIndex ? 0 : -1}
              data-state={isSelected ? "checked" : "unchecked"}
              onClick={() => setSelected(method)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                "bg-card focus-visible:ring-ring focus-visible:ring-offset-background flex w-full items-center gap-3 rounded-xl border p-3 text-left shadow-(--shadow-1) transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-foreground/30"
              )}
            >
              <span className="bg-secondary flex size-10 shrink-0 items-center justify-center rounded-full">
                {config.isMomo ? (
                  <Smartphone className="size-5" aria-hidden />
                ) : (
                  <CreditCard className="size-5" aria-hidden />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-p1 block font-medium">
                  {config.label}
                </span>
                <span className="text-muted-foreground text-p2 block">
                  {config.isMomo
                    ? "Pay with Mobile Money"
                    : "Visa / Mastercard"}
                </span>
              </span>
              {isSelected && (
                <Check className="text-primary size-5 shrink-0" aria-hidden />
              )}
            </button>
          );
        })}
      </div>

      {needsPhone && (
        <Field
          htmlFor="momo-phone"
          label="Mobile Money Number"
          required
          hint="Your Mobile Money number for this payment."
        >
          <Input
            className="h-11"
            type="tel"
            placeholder="024XXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={15}
            autoComplete="tel"
            inputMode="numeric"
          />
        </Field>
      )}

      <Button
        size="lg"
        className="w-full"
        disabled={!canProceed}
        loading={loading}
        loadingLabel="Initializing..."
        onClick={handleProceed}
      >
        Continue to Pay
      </Button>
    </div>
  );
}
