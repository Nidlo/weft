"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  Banknote,
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  CreditCard,
  Loader2,
  MessageSquare,
  Package,
  Settings,
  Star,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import {
  MY_NOTIFICATIONS,
  UNREAD_NOTIFICATIONS_COUNT,
} from "@/lib/graphql/queries/notification";
import {
  MARK_NOTIFICATION_READ,
  MARK_ALL_NOTIFICATIONS_READ,
} from "@/lib/graphql/mutations/notification";
import { useNotificationsStore } from "@/lib/stores/notifications";
import { usePushPermission } from "@/lib/hooks/use-push-notifications";
import { cn } from "@/lib/utils";
import { safeNext } from "@/lib/utils/safe-next";
import type {
  GqlNotification,
  MyNotificationsData,
  MarkNotificationReadData,
  MarkAllNotificationsReadData,
} from "@/types/graphql";

const ICON_MAP: Record<string, LucideIcon> = {
  package: Package,
  "message-square": MessageSquare,
  "credit-card": CreditCard,
  star: Star,
  wallet: Wallet,
  banknote: Banknote,
};

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function NotificationsHeading() {
  return (
    <div>
      <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
        Inbox
      </p>
      <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
        Notifications
      </h1>
      <p className="text-muted-foreground text-p3 mt-2">
        Stay updated on orders, messages, and payments.
      </p>
    </div>
  );
}

export default function NotificationsPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const router = useRouter();
  const setUnreadCount = useNotificationsStore((s) => s.setUnreadCount);
  const resetUnread = useNotificationsStore((s) => s.resetUnread);
  const {
    shouldPromptUi: shouldPromptPush,
    requestPermission: requestPushPermission,
  } = usePushPermission();

  const { data, loading, fetchMore } = useQuery<MyNotificationsData>(
    MY_NOTIFICATIONS,
    {
      variables: { first: 20, page: 1 },
      skip: !isReady || !user,
      fetchPolicy: "cache-and-network",
    }
  );

  const [markRead] = useMutation<MarkNotificationReadData>(
    MARK_NOTIFICATION_READ
  );

  const [markAllRead, { loading: markingAll }] =
    useMutation<MarkAllNotificationsReadData>(MARK_ALL_NOTIFICATIONS_READ);

  useEffect(() => {
    if (!data) return;
    const unreadOnPage = data.myNotifications.data.filter(
      (n) => !n.readAt
    ).length;
    if (
      unreadOnPage === 0 &&
      !data.myNotifications.paginatorInfo.hasMorePages
    ) {
      setUnreadCount(0);
    }
  }, [data, setUnreadCount]);

  const handleNotificationClick = useCallback(
    async (notification: GqlNotification) => {
      if (!notification.readAt) {
        try {
          await markRead({ variables: { id: notification.id } });
        } catch {
          // Silently fail
        }
      }
      if (notification.actionUrl) {
        // Links come from the server but still only ever navigate in-app.
        router.push(safeNext(notification.actionUrl, "/notifications"));
      }
    },
    [markRead, router]
  );

  const handleMarkAllRead = useCallback(async () => {
    try {
      await markAllRead({
        refetchQueries: [
          { query: MY_NOTIFICATIONS, variables: { first: 20, page: 1 } },
          { query: UNREAD_NOTIFICATIONS_COUNT },
        ],
      });
      resetUnread();
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark notifications as read");
    }
  }, [markAllRead, resetUnread]);

  const loadMore = useCallback(() => {
    if (!data?.myNotifications.paginatorInfo.hasMorePages) return;
    const currentPage = Math.ceil(data.myNotifications.data.length / 20);
    fetchMore({
      variables: { page: currentPage + 1 },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult) return prev;
        return {
          myNotifications: {
            ...fetchMoreResult.myNotifications,
            data: [
              ...prev.myNotifications.data,
              ...fetchMoreResult.myNotifications.data,
            ],
          },
        };
      },
    });
  }, [data, fetchMore]);

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="space-y-7">
          <NotificationsHeading />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  const notifications = data?.myNotifications.data ?? [];
  const hasMore = data?.myNotifications.paginatorInfo.hasMorePages ?? false;
  const hasUnread = notifications.some((n) => !n.readAt);

  return (
    <AppShell>
      <div className="space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <NotificationsHeading />
          <div className="flex items-center gap-2 sm:shrink-0">
            {hasUnread && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="relative after:absolute after:-inset-1.5"
              >
                {markingAll ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <CheckCheck className="size-3.5" aria-hidden />
                )}
                Mark all read
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="relative after:absolute after:-inset-0.5"
              asChild
            >
              <Link
                href="/notifications/preferences"
                aria-label="Notification preferences"
              >
                <Settings className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </header>

        {/* Push permission prompt */}
        {shouldPromptPush && (
          <GlassCard
            variant="solid"
            className="border-copper/30 bg-copper/5 flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4"
          >
            <span className="bg-copper/15 text-copper flex size-10 shrink-0 items-center justify-center rounded-xl">
              <BellRing className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-display text-p3 font-semibold tracking-tight">
                Enable push notifications
              </p>
              <p className="text-muted-foreground text-p1 mt-0.5">
                Get instant alerts for orders, messages, and payments - even
                when Nidlo isn&apos;t open.
              </p>
            </div>
            <Button
              onClick={() => requestPushPermission()}
              className="relative self-stretch after:absolute after:-inset-0.5 sm:self-auto"
            >
              Enable
            </Button>
          </GlassCard>
        )}

        {/* Notification list */}
        {loading && notifications.length === 0 ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <GlassCard
            variant="solid"
            className="flex flex-col items-center py-16 text-center"
          >
            <span className="bg-secondary text-foreground flex size-16 items-center justify-center rounded-xl">
              <BellOff className="size-7" aria-hidden />
            </span>
            <h2 className="text-display text-h3 mt-5 font-semibold tracking-tight">
              No notifications yet.
            </h2>
            <p className="text-muted-foreground text-p3 mx-auto mt-2 max-w-sm">
              When you get order updates, messages, or payments, they&apos;ll
              show up here.
            </p>
          </GlassCard>
        ) : (
          <GlassCard variant="solid" className="space-y-1 p-2">
            {notifications.map((notification) => {
              const IconComponent = ICON_MAP[notification.typeIcon] ?? Bell;
              const isUnread = !notification.readAt;

              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleNotificationClick(notification)}
                  className={cn(
                    "group flex min-h-11 w-full items-start gap-3 rounded-lg border border-transparent px-3 py-3 text-left",
                    "hover:bg-card transition-[background-color,box-shadow] duration-200 hover:shadow-[var(--shadow-1)] active:shadow-[var(--shadow-2)]",
                    "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-colors",
                      isUnread
                        ? "bg-copper/15 text-copper-soft ring-copper/30"
                        : "bg-secondary text-muted-foreground ring-border"
                    )}
                  >
                    <IconComponent className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <span
                        className={cn(
                          "text-display text-p3 tracking-tight",
                          isUnread
                            ? "text-foreground font-semibold"
                            : "text-foreground/80 font-medium"
                        )}
                      >
                        {notification.title}
                      </span>
                      {isUnread && (
                        <>
                          <span
                            className="bg-copper mt-2 size-2 shrink-0 rounded-full"
                            aria-hidden
                          />
                          <span className="sr-only">Unread</span>
                        </>
                      )}
                    </div>
                    <p className="text-muted-foreground text-p1 mt-0.5 line-clamp-2">
                      {notification.body}
                    </p>
                    <span
                      className={cn(
                        "text-p2 mt-1 inline-block font-medium tabular-nums",
                        isUnread ? "text-copper" : "text-muted-foreground"
                      )}
                    >
                      {timeAgo(notification.createdAt)}
                    </span>
                  </div>
                </button>
              );
            })}
          </GlassCard>
        )}

        {/* Load more */}
        {hasMore && (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadMore}
              className="relative after:absolute after:-inset-1.5"
            >
              Load more
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
