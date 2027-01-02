"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@apollo/client/react";
import { ArrowLeft, ArrowUpRight, Loader2, Users } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import {
  useConversationMessages,
  useMarkMessagesRead,
  useSendMessage,
} from "@/lib/hooks/use-messages";
import { useRealtime } from "@/providers/realtime-context";
import { useEchoReconnect } from "@/lib/hooks/use-echo-reconnect";
import { useMessagesStore } from "@/lib/stores/messages";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageBubble } from "@/components/messages/message-bubble";
import { ChatInput } from "@/components/messages/chat-input";
import { DateSeparator } from "@/components/messages/date-separator";
import { getImageKitThumbnail } from "@/lib/utils/imagekit";
import { backOnLabel } from "@/lib/utils/vacation";
import { MY_CONVERSATIONS } from "@/lib/graphql/queries/message";
import type { GqlMessage, MyConversationsData } from "@/types/graphql";

export default function ChatPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = use(params);
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { echo } = useRealtime();
  const decrementUnread = useMessagesStore((s) => s.decrementUnreadCount);
  const setActiveConversation = useMessagesStore(
    (s) => s.setActiveConversation
  );
  const hasMarkedRead = useRef(false);

  // Track active conversation so RealtimeProvider skips unread increment
  useEffect(() => {
    setActiveConversation(conversationId);
    return () => setActiveConversation(null);
  }, [conversationId, setActiveConversation]);

  // Get conversation metadata from cache
  const { data: convData } = useQuery<MyConversationsData>(MY_CONVERSATIONS, {
    fetchPolicy: "cache-first",
  });
  const conversation = convData?.myConversations.find(
    (c) => c.id === conversationId
  );
  const kind = conversation?.kind;
  const isTeam = kind === "team";

  const { messages, hasMore, loading, loadMore, refetch } =
    useConversationMessages(conversationId);
  const { sendMessage, loading: sending } = useSendMessage();
  const { markRead } = useMarkMessagesRead();

  // Mark messages as read once on mount
  useEffect(() => {
    if (hasMarkedRead.current || !isReady || !user || !conversationId) return;
    hasMarkedRead.current = true;
    markRead(conversationId);
    if (conversation?.unreadCount) {
      decrementUnread(conversation.unreadCount);
    }
  }, [
    isReady,
    user,
    conversationId,
    markRead,
    conversation?.unreadCount,
    decrementUnread,
  ]);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, scrollToBottom]);

  // Bump on reconnect so the subscription effect below re-runs and
  // re-joins the conversation channel against the fresh socket. Without
  // this, after a network blip the listener stays bound to the old
  // socket and quietly misses any messages that arrive after reconnect.
  const [reconnectVersion, setReconnectVersion] = useState(0);

  // Subscribe to new messages via WebSocket. We debounce the read mutation
  // because a burst of incoming messages would otherwise fire one POST per
  // arrival - the server only needs to know "the user is in this thread,
  // mark everything visible". 250ms collapses bursts without making the
  // sender wait too long for the read receipt.
  const markReadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!echo || !conversationId || !kind || !user?.id) return;

    const onMessage = (data: GqlMessage) => {
      // Skip events authored by the current user - they're already in the
      // optimistic cache and don't need a refetch / read-receipt round-trip.
      if (data.senderId === user.id) return;
      refetch();
      if (markReadTimerRef.current) clearTimeout(markReadTimerRef.current);
      markReadTimerRef.current = setTimeout(() => {
        markRead(conversationId);
      }, 250);
    };

    // Team messages arrive on each member's own user channel, so someone
    // removed from the team stops receiving them at once.
    if (kind === "team") {
      const userChannel = echo.private(`user.${user.id}`);
      const onTeamMessage = (data: GqlMessage) => {
        if (data.conversationId === conversationId) onMessage(data);
      };
      userChannel.listen(".message.sent", onTeamMessage);

      return () => {
        if (markReadTimerRef.current) clearTimeout(markReadTimerRef.current);
        userChannel.stopListening(".message.sent", onTeamMessage);
      };
    }

    const channel = echo.private(`conversation.${conversationId}`);
    channel.listen(".message.sent", onMessage);
    channel.listen(".messages.read", () => {
      refetch();
    });

    return () => {
      if (markReadTimerRef.current) clearTimeout(markReadTimerRef.current);
      echo.leave(`conversation.${conversationId}`);
    };
  }, [
    echo,
    conversationId,
    kind,
    user?.id,
    refetch,
    markRead,
    reconnectVersion,
  ]);

  // Refetch + bump the channel-subscription version when the socket
  // reconnects. Refetch fills the message-list gap; the version bump
  // forces a clean re-join of the private channel above.
  const handleReconnect = useCallback(() => {
    refetch();
    setReconnectVersion((v) => v + 1);
  }, [refetch]);
  useEchoReconnect(echo, handleReconnect);

  // Handle scroll to top for loading more messages
  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container || !hasMore || loading) return;
    if (container.scrollTop < 100) {
      loadMore();
    }
  }, [hasMore, loading, loadMore]);

  const handleSend = async (body?: string, mediaUrl?: string) => {
    await sendMessage({
      conversationId,
      body: body || undefined,
      mediaUrl: mediaUrl || undefined,
    });
  };

  // Hooks must run on every render - keep useMemo above any early return.
  const messagesByDate = useMemo(() => {
    const displayMessages = [...messages].reverse();
    const groups: { date: string; msgs: typeof displayMessages }[] = [];
    let currentDate = "";
    for (const msg of displayMessages) {
      const msgDate = new Date(msg.createdAt).toDateString();
      if (msgDate !== currentDate) {
        currentDate = msgDate;
        groups.push({ date: msg.createdAt, msgs: [] });
      }
      groups[groups.length - 1].msgs.push(msg);
    }
    return groups;
  }, [messages]);

  const other =
    conversation?.designerId === user?.id
      ? conversation?.client
      : conversation?.designer;
  const garmentLabel = (
    conversation?.order.blueprint as Record<string, unknown> | null | undefined
  )?.garment_type as string | undefined;

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="-mx-4 flex h-[calc(100dvh-4rem-4rem)] flex-col sm:-mx-6 md:mx-0 md:h-[calc(100dvh-4rem-1rem)]">
        {/* Chat header - glass surface, sticky to the top of the chat */}
        <header className="border-border/60 bg-background/70 flex items-center gap-3 border-b px-3 py-3 backdrop-blur-xl backdrop-saturate-150 sm:px-4">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to messages"
            onClick={() => router.back()}
            className="relative shrink-0 after:absolute after:-inset-0.5"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </Button>
          {conversation && (isTeam || other) ? (
            <>
              <Avatar className="ring-border size-10 shrink-0 ring-1">
                {!isTeam && other?.avatarUrl && (
                  <AvatarImage
                    src={getImageKitThumbnail(other.avatarUrl, 80)}
                    alt={other.fullName ?? ""}
                  />
                )}
                <AvatarFallback className="bg-secondary text-sm font-medium">
                  {isTeam ? (
                    <Users className="size-4" aria-hidden />
                  ) : (
                    (other?.fullName ?? "?").charAt(0).toUpperCase()
                  )}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <h1
                    className={
                      isTeam
                        ? "text-display text-p3 truncate font-semibold tracking-tight capitalize"
                        : "text-display text-p3 truncate font-semibold tracking-tight"
                    }
                  >
                    {isTeam
                      ? (garmentLabel?.replace(/_/g, " ") ?? "Order")
                      : other?.fullName}
                  </h1>
                  {isTeam && (
                    <Badge variant="secondary" className="shrink-0">
                      Team
                    </Badge>
                  )}
                </div>
                {conversation.order && (
                  <Link
                    href={`/orders/${conversation.order.id}`}
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p2 relative inline-flex items-center gap-1 rounded-sm font-medium transition-colors outline-none after:absolute after:-inset-x-1 after:-inset-y-3.5 focus-visible:ring-2 focus-visible:ring-offset-2"
                  >
                    View order
                    <ArrowUpRight className="size-3" aria-hidden />
                  </Link>
                )}
              </div>
            </>
          ) : (
            <Skeleton className="h-9 w-32" />
          )}
        </header>

        {/* Messages area */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 space-y-2 overflow-y-auto px-3 py-5 sm:px-4"
        >
          {hasMore && (
            <div className="flex justify-center py-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={loadMore}
                disabled={loading}
                className="text-muted-foreground relative after:absolute after:-inset-1.5"
              >
                {loading && (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                )}
                Load older messages
              </Button>
            </div>
          )}

          {messagesByDate.map((group) => (
            <div key={group.date}>
              <DateSeparator date={group.date} />
              <div className="space-y-0.5">
                {group.msgs.map((msg, idx) => {
                  const prev = group.msgs[idx - 1];
                  const next = group.msgs[idx + 1];
                  const isGroupTail = !next || next.senderId !== msg.senderId;
                  const isOwn = msg.senderId === user.id;
                  const showSender =
                    isTeam &&
                    !isOwn &&
                    (!prev || prev.senderId !== msg.senderId);
                  return (
                    <div key={msg.id} className={isGroupTail ? "mb-2" : ""}>
                      {showSender && (
                        <p className="text-muted-foreground text-p2 mb-0.5 px-1 font-medium">
                          {msg.sender.fullName ?? msg.sender.firstName}
                        </p>
                      )}
                      <MessageBubble
                        message={msg}
                        isOwn={isOwn}
                        showReadReceipt={isOwn && !isTeam}
                        isGroupTail={isGroupTail}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-display text-h3 font-semibold tracking-tight">
                Say hello.
              </p>
              <p className="text-muted-foreground text-p1 mt-2 max-w-xs text-pretty">
                This is the start of your conversation. Share details, ask
                questions, send photos.
              </p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {conversation?.designerBackOn &&
          kind === "client" &&
          user?.id === conversation.clientId && (
            <p
              role="status"
              className="bg-muted text-muted-foreground text-p1 px-4 py-2 text-center"
            >
              {conversation.designer.firstName ?? "The designer"} is away.{" "}
              {backOnLabel(conversation.designerBackOn)}. You can still write.
            </p>
          )}

        {/* Input area */}
        <ChatInput onSend={handleSend} sending={sending} />
      </div>
    </AppShell>
  );
}
