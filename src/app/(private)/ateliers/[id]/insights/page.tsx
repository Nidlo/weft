"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { format, subDays } from "date-fns";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { ATELIER, ATELIER_INSIGHTS } from "@/lib/graphql/queries/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import type { GqlAtelier, GqlAtelierMemberInsight } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const PRESETS = [7, 30, 90];

/** The last `days` days, today included. */
function lastDays(days: number) {
  const today = new Date();
  return {
    from: format(subDays(today, days - 1), "yyyy-MM-dd"),
    to: format(today, "yyyy-MM-dd"),
  };
}

export default function AtelierInsightsPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const [range, setRange] = useState(() => lastDays(30));

  const atelierQuery = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id },
    skip: !isReady || !enabled,
  });
  const atelier = atelierQuery.data?.atelier;
  const allowed =
    !!atelier &&
    (atelier.isOwner ||
      (atelier.viewerPermissions ?? []).includes("see_insights"));
  const insightsQuery = useQuery<{
    atelierInsights: GqlAtelierMemberInsight[];
  }>(ATELIER_INSIGHTS, {
    variables: { atelierId: id, ...range },
    skip: !allowed || !range.from || !range.to,
  });
  const rows = insightsQuery.data?.atelierInsights;
  const error = atelierQuery.error ?? insightsQuery.error;

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-6">
        <div>
          <Link
            href={`/ateliers/${id}`}
            className="text-muted-foreground hover:text-foreground text-p1 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to atelier
          </Link>
          <h1 className="text-display text-h1 mt-4 leading-tight font-semibold tracking-tight">
            Insights
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            How each member&apos;s work is going.
          </p>
        </div>

        {allowed && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((days) => {
                const preset = lastDays(days);
                const active =
                  preset.from === range.from && preset.to === range.to;
                return (
                  <Button
                    key={days}
                    size="sm"
                    variant={active ? "default" : "outline"}
                    aria-pressed={active}
                    onClick={() => setRange(preset)}
                  >
                    Last {days} days
                  </Button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="insights-from">From</Label>
                <Input
                  id="insights-from"
                  type="date"
                  value={range.from}
                  onChange={(e) => setRange({ ...range, from: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="insights-to">To</Label>
                <Input
                  id="insights-to"
                  type="date"
                  value={range.to}
                  onChange={(e) => setRange({ ...range, to: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {error ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            {serverErrorMessage(error, "Couldn't load the insights.")}
          </GlassCard>
        ) : atelier && !allowed ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            You don&apos;t have access to insights for this atelier.
          </GlassCard>
        ) : allowed && (!range.from || !range.to) ? (
          <GlassCard variant="solid" className="text-muted-foreground p-6">
            Pick both dates to see the numbers.
          </GlassCard>
        ) : !rows ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <InsightRows rows={rows} />
        )}
      </div>
    </AppShell>
  );
}

function InsightRows({ rows }: { rows: GqlAtelierMemberInsight[] }) {
  const most = Math.max(1, ...rows.map((row) => row.started));
  return (
    <GlassCard variant="solid" className="p-2">
      <ul className="divide-border divide-y">
        {rows.map((row) => (
          <li key={row.userId} className="space-y-3 px-4 py-4">
            <div>
              <p className="text-p1 truncate font-medium">{row.name}</p>
              <p className="text-muted-foreground text-p3">Work started</p>
              <div className="mt-1 flex items-center gap-2">
                <div className="flex-1">
                  <div
                    aria-hidden
                    className="bg-primary h-3 rounded-r-[4px]"
                    style={{ width: `${(row.started / most) * 100}%` }}
                  />
                </div>
                <span className="text-p2 w-8 text-right tabular-nums">
                  {row.started}
                </span>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <Stat label="Open now" value={String(row.openNow)} />
              <Stat label="Avg step time" value={stepTime(row.avgStepHours)} />
              <Stat label="On time" value={onTime(row)} />
              <Stat
                label="Changes requested"
                value={String(row.changesRequested)}
              />
            </dl>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-p3">{label}</dt>
      <dd className="text-p2 font-medium">{value}</dd>
    </div>
  );
}

function stepTime(hours: number | null): string {
  if (hours === null) return "n/a";
  if (hours < 1) return "Under 1 h";
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = Math.round((hours / 24) * 10) / 10;
  return days === 1 ? "1 day" : `${days} days`;
}

function onTime(row: GqlAtelierMemberInsight): string {
  if (row.onTimeRate === null) return "n/a";
  const count = Math.round(row.onTimeRate * row.finished);
  return `${Math.round(row.onTimeRate * 100)}% · ${count} of ${row.finished}`;
}
