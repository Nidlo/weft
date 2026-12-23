"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DISCONNECT_CONTACT_CHANNEL,
  MAKE_PRIMARY_CONTACT_CHANNEL,
} from "@/lib/graphql/mutations/messaging";
import { SEND_TEST_MESSAGE } from "@/lib/graphql/mutations/notification";
import { CONTACT_CHANNELS } from "@/lib/graphql/queries/messaging";
import { NOTIFICATION_MATRIX } from "@/lib/graphql/queries/notification";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import type { NotificationChannelKey } from "@/types/graphql";

import { CHANNEL_LABEL } from "./preference-grid";

interface ContactChannelRow {
  id: string;
  app: "TELEGRAM" | "WHATSAPP" | "MESSENGER" | "INSTAGRAM";
  displayHandle: string;
  isPrimary: boolean;
}

/** Channels that aren't chat apps but can still take a test message. */
const OTHER_TESTABLE: NotificationChannelKey[] = ["PUSH", "EMAIL", "SMS"];

interface Props {
  /** Channels that can reach the user right now, from the matrix. */
  available: NotificationChannelKey[];
}

/**
 * The user's connected chat apps with disconnect, make-primary and a test
 * message, plus test buttons for the other channels that can reach them.
 */
export function ConnectedChannels({ available }: Props) {
  const { data } = useQuery<{ contactChannels: ContactChannelRow[] }>(
    CONTACT_CHANNELS,
    { fetchPolicy: "cache-and-network" }
  );
  const refetch = {
    refetchQueries: [
      { query: CONTACT_CHANNELS },
      { query: NOTIFICATION_MATRIX },
    ],
  };
  const [disconnect] = useMutation(DISCONNECT_CONTACT_CHANNEL, refetch);
  const [makePrimary] = useMutation(MAKE_PRIMARY_CONTACT_CHANNEL, refetch);
  const [sendTest] = useMutation(SEND_TEST_MESSAGE);

  const run = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      toast.success(success);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const test = (channel: NotificationChannelKey) =>
    run(
      () => sendTest({ variables: { channel } }),
      `Test sent. Check ${CHANNEL_LABEL[channel]}.`
    );

  const chats = (data?.contactChannels ?? []).filter(
    (c): c is ContactChannelRow & { app: "TELEGRAM" | "WHATSAPP" } =>
      c.app === "TELEGRAM" || c.app === "WHATSAPP"
  );
  const others = OTHER_TESTABLE.filter((c) => available.includes(c));

  return (
    <div className="space-y-4">
      {chats.length === 0 ? (
        <p className="text-muted-foreground text-p1">
          No chat apps connected yet.
        </p>
      ) : (
        <ul className="divide-border/60 divide-y">
          {chats.map((chat) => (
            <li
              key={chat.id}
              className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="text-p3 flex items-center gap-2 font-semibold">
                  {CHANNEL_LABEL[chat.app]}
                  {chat.isPrimary && <Badge>Primary</Badge>}
                </p>
                <p className="text-muted-foreground text-p2 truncate">
                  {chat.displayHandle}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  className="after:absolute after:-inset-1.5"
                  variant="outline"
                  onClick={() => test(chat.app)}
                >
                  Send test message
                </Button>
                {!chat.isPrimary && (
                  <Button
                    size="sm"
                    className="after:absolute after:-inset-1.5"
                    variant="outline"
                    onClick={() =>
                      run(
                        () => makePrimary({ variables: { id: chat.id } }),
                        `${CHANNEL_LABEL[chat.app]} is now your primary app.`
                      )
                    }
                  >
                    Make primary
                  </Button>
                )}
                <Button
                  size="sm"
                  className="after:absolute after:-inset-1.5"
                  variant="ghost"
                  onClick={() =>
                    run(
                      () => disconnect({ variables: { id: chat.id } }),
                      `${CHANNEL_LABEL[chat.app]} disconnected.`
                    )
                  }
                >
                  Disconnect
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {others.map((channel) => (
            <Button
              key={channel}
              size="sm"
              className="after:absolute after:-inset-1.5"
              variant="outline"
              onClick={() => test(channel)}
            >
              Test {CHANNEL_LABEL[channel]}
            </Button>
          ))}
        </div>
      )}

      <Link
        href="/settings/messaging"
        className="text-copper text-p1 focus-visible:ring-ring focus-visible:ring-offset-background relative inline-block rounded-sm underline-offset-4 outline-none after:absolute after:-inset-x-1 after:-inset-y-3 hover:underline focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        Connect another app
      </Link>
    </div>
  );
}
