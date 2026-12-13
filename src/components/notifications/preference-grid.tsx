"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { SET_NOTIFICATION_PREFERENCE } from "@/lib/graphql/mutations/notification";
import { NOTIFICATION_MATRIX } from "@/lib/graphql/queries/notification";
import type {
  NotificationCell,
  NotificationChannelKey,
  NotificationMatrixData,
  NotificationRow,
  SetNotificationPreferenceData,
} from "@/types/graphql";

export const CHANNEL_LABEL: Record<NotificationChannelKey, string> = {
  IN_APP: "In-app",
  PUSH: "Push",
  EMAIL: "Email",
  SMS: "SMS",
  TELEGRAM: "Telegram",
  WHATSAPP: "WhatsApp",
};

/** Channels a user connects on the "Phone & messaging apps" screen. */
const CONNECTABLE: NotificationChannelKey[] = ["SMS", "TELEGRAM", "WHATSAPP"];

interface Props {
  rows: NotificationRow[];
}

/**
 * Categories by channels. Each switch saves on its own; while it saves the
 * cell shows a spinner, and a failed save puts the switch back.
 */
export function PreferenceGrid({ rows }: Props) {
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [save] = useMutation<SetNotificationPreferenceData>(
    SET_NOTIFICATION_PREFERENCE
  );
  const channels = rows[0]?.cells.map((c) => c.channel) ?? [];

  const toggle = async (row: NotificationRow, cell: NotificationCell) => {
    const key = `${row.category}:${cell.channel}`;
    const enabled = !cell.enabled;
    setPending((p) => ({ ...p, [key]: enabled }));
    try {
      await save({
        variables: { category: row.category, channel: cell.channel, enabled },
        update: (cache, { data }) => {
          const saved = data?.setNotificationPreference;
          if (!saved) return;
          cache.updateQuery<NotificationMatrixData>(
            { query: NOTIFICATION_MATRIX },
            (current) =>
              current && {
                notificationMatrix: {
                  ...current.notificationMatrix,
                  rows: current.notificationMatrix.rows.map((r) =>
                    r.category === saved.category ? saved : r
                  ),
                },
              }
          );
        },
      });
    } catch {
      toast.error("Couldn't save that change. Try again.");
    } finally {
      setPending((p) => {
        const next = { ...p };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div className="divide-border/60 divide-y">
      <div
        aria-hidden
        className="text-muted-foreground hidden grid-cols-[minmax(7rem,1fr)_repeat(6,4.5rem)] items-center pb-3 text-[10px] font-semibold tracking-[0.16em] uppercase sm:grid"
      >
        <span />
        {channels.map((channel) => (
          <span key={channel} className="text-center">
            {CHANNEL_LABEL[channel]}
          </span>
        ))}
      </div>

      {rows.map((row) => (
        <div
          key={row.category}
          className="py-4 sm:grid sm:grid-cols-[minmax(7rem,1fr)_repeat(6,4.5rem)] sm:items-center"
        >
          <p className="text-display mb-3 text-sm font-semibold tracking-tight sm:mb-0">
            {row.label}
          </p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:contents">
            {row.cells.map((cell) => {
              const key = `${row.category}:${cell.channel}`;
              const busy = key in pending;
              const checked = busy ? pending[key] : cell.enabled;
              const locked =
                cell.channel === "IN_APP" || (!cell.available && !cell.enabled);
              return (
                <div
                  key={cell.channel}
                  className="flex items-center justify-between gap-2 sm:flex-col sm:justify-center sm:gap-1"
                >
                  <span className="text-muted-foreground text-xs sm:sr-only">
                    {CHANNEL_LABEL[cell.channel]}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {busy && (
                      <Loader2
                        className="text-muted-foreground h-3.5 w-3.5 animate-spin"
                        aria-label="Saving"
                      />
                    )}
                    <Switch
                      checked={checked}
                      disabled={locked || busy}
                      onCheckedChange={() => toggle(row, cell)}
                      aria-label={`${row.label} by ${CHANNEL_LABEL[cell.channel]}`}
                    />
                  </span>
                  {!cell.available && CONNECTABLE.includes(cell.channel) && (
                    <Link
                      href="/settings/messaging"
                      className="text-copper text-[11px] underline-offset-4 hover:underline"
                    >
                      Connect
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
