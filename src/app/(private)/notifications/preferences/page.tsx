"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation } from "@apollo/client/react";
import { ArrowLeft, Check, Moon } from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassCard } from "@/components/ui/glass-card";
import { PreferenceGrid } from "@/components/notifications/preference-grid";
import { ConnectedChannels } from "@/components/notifications/connected-channels";
import { NOTIFICATION_MATRIX } from "@/lib/graphql/queries/notification";
import { UPDATE_QUIET_HOURS } from "@/lib/graphql/mutations/notification";
import type {
  NotificationMatrixData,
  UpdateQuietHoursData,
} from "@/types/graphql";

export default function NotificationPreferencesPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });

  const { data } = useQuery<NotificationMatrixData>(NOTIFICATION_MATRIX, {
    skip: !isReady || !user,
    fetchPolicy: "cache-and-network",
  });
  const matrix = data?.notificationMatrix ?? null;

  // Null means "not edited": the inputs show the saved window until the
  // user types, without copying fetched data into state in an effect.
  const [quietStartEdit, setQuietStart] = useState<string | null>(null);
  const [quietEndEdit, setQuietEnd] = useState<string | null>(null);
  const quietStart = quietStartEdit ?? matrix?.quietHoursStart ?? "";
  const quietEnd = quietEndEdit ?? matrix?.quietHoursEnd ?? "";

  const [updateQuiet, { loading: savingQuiet }] =
    useMutation<UpdateQuietHoursData>(UPDATE_QUIET_HOURS, {
      refetchQueries: [{ query: NOTIFICATION_MATRIX }],
    });

  const handleSaveQuietHours = async () => {
    try {
      const start = quietStart || null;
      const end = quietEnd || null;
      await updateQuiet({ variables: { start, end } });
      toast.success(start ? "Quiet hours updated" : "Quiet hours disabled");
    } catch {
      toast.error("Failed to update quiet hours");
    }
  };

  const available =
    matrix?.rows[0]?.cells.filter((c) => c.available).map((c) => c.channel) ??
    [];

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="space-y-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-7">
        <div>
          <Link
            href="/notifications"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to notifications
          </Link>
          <header className="mt-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Inbox
            </p>
            <h1 className="text-display mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
              Notification settings
            </h1>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">
              Choose where each kind of message reaches you.
            </p>
          </header>
        </div>

        <section>
          <header className="mb-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Channels
            </p>
            <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Messages by app
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Changes save as you go. In-app notifications are always on.
            </p>
          </header>

          <GlassCard variant="solid" className="p-5 sm:p-6">
            {matrix ? (
              <PreferenceGrid rows={matrix.rows} />
            ) : (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            )}
          </GlassCard>
        </section>

        <section>
          <header className="mb-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Connected apps
            </p>
            <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Where Nidlo can reach you
            </h2>
          </header>
          <GlassCard variant="solid" className="p-5 sm:p-6">
            <ConnectedChannels available={available} />
          </GlassCard>
        </section>

        {/* Quiet hours */}
        <section>
          <header className="mb-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Do not disturb
            </p>
            <h2 className="text-display mt-1.5 flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
              <Moon className="text-foreground/80 h-5 w-5" aria-hidden />
              Quiet hours
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Pause push and SMS during specific hours. In-app notifications are
              still saved.
            </p>
          </header>

          <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quiet-start" className="text-sm">
                  Start
                </Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={quietStart}
                  onChange={(e) => setQuietStart(e.target.value)}
                  placeholder="22:00"
                  className="h-11 tabular-nums"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quiet-end" className="text-sm">
                  End
                </Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={quietEnd}
                  onChange={(e) => setQuietEnd(e.target.value)}
                  placeholder="07:00"
                  className="h-11 tabular-nums"
                />
              </div>
            </div>
            <p className="text-muted-foreground text-xs">
              Leave both empty to disable. Supports overnight windows (e.g.
              22:00 → 07:00).
            </p>
            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <Button
                variant="luxe"
                size="lg"
                onClick={handleSaveQuietHours}
                loading={savingQuiet}
                loadingLabel="Saving..."
                className="gap-1.5 sm:flex-1"
              >
                <Check className="h-4 w-4" aria-hidden />
                Save quiet hours
              </Button>
              {(quietStart || quietEnd) && (
                <Button
                  variant="ghost"
                  size="lg"
                  className="text-muted-foreground"
                  onClick={() => {
                    setQuietStart("");
                    setQuietEnd("");
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </GlassCard>
        </section>
      </div>
    </AppShell>
  );
}
