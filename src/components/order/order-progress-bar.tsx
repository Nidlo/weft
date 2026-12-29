"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRODUCTION_STAGES, getStatusConfig } from "@/lib/utils/order";

interface OrderProgressBarProps {
  currentStatus: string;
  /** The order's own stages; without them the bar shows Nidlo's stages. */
  steps?: { id: string; name: string }[];
  currentStepId?: string | null;
  /** Stages production started past: status values or step ids. Shown as skipped, never done. */
  skipped?: string[];
}

interface Dot {
  key: string;
  label: string;
}

export function OrderProgressBar({
  currentStatus,
  steps = [],
  currentStepId,
  skipped = [],
}: OrderProgressBarProps) {
  const statusIndex = PRODUCTION_STAGES.indexOf(
    currentStatus as (typeof PRODUCTION_STAGES)[number]
  );

  // Only show for production-phase orders
  if (statusIndex < 0) return null;

  const custom = steps.length > 0;
  const dots: Dot[] = custom
    ? [
        { key: "confirmed", label: getStatusConfig("confirmed").label },
        ...steps.map((step) => ({ key: step.id, label: step.name })),
        { key: "delivered", label: getStatusConfig("delivered").label },
      ]
    : PRODUCTION_STAGES.map((stage) => ({
        key: stage,
        label: getStatusConfig(stage).label,
      }));
  const currentIndex = !custom
    ? statusIndex
    : currentStatus === "delivered"
      ? dots.length - 1
      : Math.max(
          0,
          dots.findIndex((dot) => dot.key === currentStepId)
        );

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex min-w-[500px] items-center justify-between px-2 py-4">
        {dots.map((dot, index) => {
          const isSkipped = index < currentIndex && skipped.includes(dot.key);
          const isCompleted = index < currentIndex && !isSkipped;
          const isCurrent = index === currentIndex;
          const nextSkipped = skipped.includes(dots[index + 1]?.key ?? "");

          return (
            <div
              key={dot.key}
              className="flex flex-1 items-center last:flex-none"
            >
              {/* Dot */}
              <div className="flex flex-col items-center">
                <div
                  data-state={
                    isSkipped
                      ? "skipped"
                      : isCompleted
                        ? "complete"
                        : isCurrent
                          ? "current"
                          : "upcoming"
                  }
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "text-p2 flex size-8 items-center justify-center rounded-full border-2 font-medium transition-colors",
                    isCompleted &&
                      "border-primary bg-primary text-primary-foreground",
                    isCurrent &&
                      "border-primary bg-background text-foreground ring-copper ring-offset-background ring-2 ring-offset-2",
                    isSkipped &&
                      "border-border text-muted-foreground border-dashed",
                    !isCompleted &&
                      !isCurrent &&
                      !isSkipped &&
                      "border-border text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-4" aria-hidden />
                  ) : (
                    index + 1
                  )}
                </div>
                <span
                  className={cn(
                    "text-p2 mt-2 text-center leading-tight",
                    isCurrent
                      ? "text-foreground font-semibold"
                      : "text-muted-foreground"
                  )}
                >
                  {dot.label}
                  {isSkipped && <span className="text-p4 block">Skipped</span>}
                </span>
              </div>

              {/* Connector line */}
              {index < dots.length - 1 && (
                <div
                  className={cn(
                    "mx-1 h-0.5 flex-1",
                    index < currentIndex && !isSkipped && !nextSkipped
                      ? "bg-primary"
                      : "bg-border"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
