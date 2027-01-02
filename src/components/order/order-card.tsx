"use client";

import Link from "next/link";
import { Calendar, Flame, User } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { PaymentStatusBadge } from "@/components/payment/payment-status-badge";
import {
  formatPesewas,
  getDaysUntilDeadline,
  getDeadlineColor,
  getStatusConfig,
  isDesignerComplete,
} from "@/lib/utils/order";
import { cn } from "@/lib/utils";
import type { GqlOrder, GqlUser } from "@/types/graphql";

interface OrderCardProps {
  order: GqlOrder & { client?: GqlUser; designer?: GqlUser };
  viewAs: "client" | "designer";
}

export function OrderCard({ order, viewAs }: OrderCardProps) {
  const statusConfig = getStatusConfig(order.status);
  const otherParty = viewAs === "client" ? order.designer : order.client;
  const garmentType = order.blueprint?.garment_type ?? "Garment";
  const price = order.confirmedPrice ?? order.counterPrice ?? order.budgetMax;

  // For internal orders with no linked client, show clientName or fallback
  const otherPartyName =
    viewAs === "designer" && !otherParty
      ? (order.clientDisplayName ?? order.clientName ?? "Walk-in client")
      : (otherParty?.fullName ?? "Unknown");
  const otherPartyInitial = (otherPartyName ?? "?").charAt(0).toUpperCase();

  return (
    <Link
      href={`/orders/${order.id}`}
      className="group focus-visible:ring-ring focus-visible:ring-offset-background block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <GlassCard
        variant="solid"
        interactive
        glow="copper"
        className="flex items-center gap-4 rounded-xl p-4 sm:p-5"
      >
        <Avatar className="ring-border size-11 shrink-0 ring-1">
          <AvatarFallback className="bg-secondary text-p1 font-medium">
            {otherPartyInitial}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-display text-p1 truncate font-semibold capitalize">
              {garmentType.replace(/_/g, " ")}
            </span>
            <Badge variant={statusConfig.tone}>{statusConfig.label}</Badge>
            {order.isInternal && (
              <Badge variant="neutral" bordered>
                Internal
              </Badge>
            )}
            <PaymentStatusBadge summary={order.paymentSummary ?? null} />
          </div>

          <p className="text-muted-foreground text-p2 flex items-center gap-1 truncate">
            <User className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">
              <span className="text-muted-foreground/70">
                {viewAs === "client" ? "Designer" : "Client"}
              </span>{" "}
              ·{" "}
              <span className="text-foreground font-medium">
                {otherPartyName}
              </span>
            </span>
          </p>

          <div className="text-p2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {price != null && (
              <span className="text-foreground text-p1 font-semibold tabular-nums">
                {formatPesewas(price)}
              </span>
            )}
            {order.status === "ready" && (
              <>
                <span className="text-muted-foreground/40" aria-hidden>
                  ·
                </span>
                <span className="text-muted-foreground flex items-center gap-1 font-medium">
                  <Calendar className="size-3.5" aria-hidden />
                  Awaiting client confirmation
                </span>
              </>
            )}
            {!isDesignerComplete(order.status) && (
              <>
                <span className="text-muted-foreground/40" aria-hidden>
                  ·
                </span>
                <span
                  className={cn(
                    "flex items-center gap-1 font-medium",
                    getDeadlineColor(order.deadline, order.status)
                  )}
                >
                  <Calendar className="size-3.5" aria-hidden />
                  {getDaysUntilDeadline(order.deadline, order.status)}
                </span>
              </>
            )}
            {order.isRush && (
              <Badge variant="warning">
                <Flame aria-hidden />
                Rush
              </Badge>
            )}
          </div>
        </div>
      </GlassCard>
    </Link>
  );
}
