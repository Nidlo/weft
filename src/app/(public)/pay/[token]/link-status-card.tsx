import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";

type LinkStatusTone = "neutral" | "info" | "success" | "warning" | "error";

const TILE: Record<LinkStatusTone, string> = {
  neutral: "bg-secondary text-muted-foreground",
  info: "bg-status-info-soft text-status-info-fg",
  success: "bg-status-success-soft text-status-success-fg",
  warning: "bg-status-warning-soft text-status-warning-fg",
  error: "bg-status-error-soft text-status-error-fg",
};

/**
 * Result card for the shared payment link: icon tile, status tag, the
 * page's single h1, an explanation and optional actions.
 */
export function LinkStatusCard({
  tone,
  tag,
  icon: Icon,
  title,
  body,
  actions,
  testId,
}: {
  tone: LinkStatusTone;
  tag: string;
  icon: LucideIcon;
  title: string;
  body: React.ReactNode;
  actions?: React.ReactNode;
  testId?: string;
}) {
  return (
    <GlassCard
      variant="solid"
      className="flex flex-col items-center gap-4 p-6 text-center sm:p-8"
      data-testid={testId}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-xl",
          TILE[tone]
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <Badge variant={tone}>{tag}</Badge>
      <div className="space-y-2">
        <h1 className="text-display text-h3 font-semibold tracking-tight">
          {title}
        </h1>
        <p className="text-muted-foreground text-p3 mx-auto max-w-xs">{body}</p>
      </div>
      {actions !== undefined && (
        <div className="flex flex-wrap justify-center gap-3">{actions}</div>
      )}
    </GlassCard>
  );
}
