"use client";

import Link from "next/link";
import { ImageIcon, Package, Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/lib/stores/auth";
import { getImageKitThumbnail } from "@/lib/utils/imagekit";
import { cn } from "@/lib/utils";
import type { GqlConversation } from "@/types/graphql";

function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "now";
  if (diffMins < 60) return `${diffMins}m`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function getInitials(name: string | null): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

interface ConversationListItemProps {
  conversation: GqlConversation;
}

export function ConversationListItem({
  conversation,
}: ConversationListItemProps) {
  const userId = useAuthStore((s) => s.user?.id);
  const isTeam = conversation.kind === "team";
  const other =
    conversation.designerId === userId
      ? conversation.client
      : conversation.designer;

  const latest = conversation.latestMessage;
  const garmentType = (
    conversation.order.blueprint as Record<string, unknown> | null
  )?.garment_type as string | undefined;
  const garmentLabel = garmentType?.replace(/_/g, " ");
  const title = isTeam
    ? (garmentLabel ?? "Order")
    : (other?.fullName ?? "Unknown");

  let preview = "";
  if (latest) {
    if (latest.mediaUrl && !latest.body) {
      preview = "Sent a photo";
    } else if (latest.body) {
      preview =
        latest.body.length > 60
          ? latest.body.substring(0, 60) + "..."
          : latest.body;
    }
  }

  const isUnread = conversation.unreadCount > 0;

  return (
    <Link
      href={`/messages/${conversation.id}`}
      className={cn(
        "group flex min-h-11 items-center gap-3 rounded-lg border border-transparent px-3 py-3 outline-none",
        "transition-[box-shadow,border-color,background-color] duration-200",
        "hover:bg-card hover:shadow-[var(--shadow-1)] active:shadow-[var(--shadow-2)]",
        "focus-visible:bg-card focus-visible:ring-ring focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2"
      )}
    >
      <Avatar className="ring-border size-12 shrink-0 ring-1">
        {!isTeam && other?.avatarUrl && (
          <AvatarImage
            src={getImageKitThumbnail(other.avatarUrl, 100)}
            alt={other.fullName ?? ""}
          />
        )}
        <AvatarFallback className="bg-secondary font-medium">
          {isTeam ? (
            <Users className="size-5" aria-hidden />
          ) : (
            getInitials(other?.fullName ?? null)
          )}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "text-p3 truncate tracking-tight",
                isTeam && "capitalize",
                isUnread
                  ? "text-foreground font-semibold"
                  : "text-foreground/90 font-medium"
              )}
            >
              {title}
            </span>
            {isTeam && (
              <Badge variant="secondary" className="shrink-0">
                Team
              </Badge>
            )}
          </span>
          <span
            className={cn(
              "text-p2 shrink-0 font-medium tabular-nums",
              isUnread ? "text-copper" : "text-muted-foreground"
            )}
          >
            {formatRelativeTime(conversation.lastMessageAt)}
          </span>
        </div>

        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span
            className={cn(
              "text-p1 flex min-w-0 items-center gap-1 truncate",
              isUnread ? "text-foreground/85" : "text-muted-foreground"
            )}
          >
            {latest?.mediaUrl && !latest.body && (
              <ImageIcon className="size-3.5 shrink-0" aria-hidden />
            )}
            <span className="truncate">{preview || "No messages yet"}</span>
          </span>
          {isUnread && (
            <Badge className="min-w-6 font-semibold tabular-nums">
              {conversation.unreadCount}
              <span className="sr-only"> unread</span>
            </Badge>
          )}
        </div>

        {garmentLabel && !isTeam && (
          <span className="text-muted-foreground/80 text-p4 mt-1 inline-flex items-center gap-1 tracking-[0.14em] uppercase">
            <Package className="text-copper size-3" aria-hidden />
            <span className="capitalize">{garmentLabel}</span>
          </span>
        )}
      </div>
    </Link>
  );
}
