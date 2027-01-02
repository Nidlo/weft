"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client/react";
import { addDays, addYears, format } from "date-fns";
import { toast } from "sonner";

import { extractErrorMessage } from "@/lib/graphql/error-code";
import { SET_VACATION } from "@/lib/graphql/mutations/profile";
import { MY_VACATION } from "@/lib/graphql/queries/designer";
import { backOnLabel } from "@/lib/utils/vacation";
import type { MyVacationData, SetVacationData } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const API_DATE = "yyyy-MM-dd";

/** Starts, moves and ends the designer's vacation. */
export function VacationCard() {
  const [picked, setPicked] = useState<string | null>(null);
  const { data, loading, error, refetch } = useQuery<MyVacationData>(
    MY_VACATION,
    { fetchPolicy: "cache-and-network" }
  );
  const [setVacation, { loading: saving }] = useMutation<
    SetVacationData,
    { backOn: string | null }
  >(SET_VACATION, {
    update(cache, { data: saved }) {
      if (!saved) return;
      cache.writeQuery<MyVacationData>({
        query: MY_VACATION,
        data: { myVacation: saved.setVacation },
      });
    },
  });

  const vacation = data?.myVacation;
  if (!vacation) {
    if (loading || !error) {
      return <Skeleton className="h-48 w-full rounded-2xl" />;
    }
    return (
      <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
        <p role="alert" className="text-p1">
          We couldn&apos;t load your vacation.
        </p>
        <Button variant="outline" size="sm" onClick={() => void refetch()}>
          Try again
        </Button>
      </GlassCard>
    );
  }

  const { backOn, waitingOrders } = vacation;
  const date = picked ?? backOn ?? "";

  async function save(next: string | null) {
    try {
      await setVacation({ variables: { backOn: next } });
      setPicked(null);
      toast.success(next ? "Vacation saved." : "Vacation ended.");
    } catch (err) {
      toast.error(
        extractErrorMessage(err, "Could not save your vacation. Try again.")
      );
    }
  }

  return (
    <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
      <div role="status">
        {backOn && (
          <p className="text-p3 font-medium">
            You&apos;re away. {backOnLabel(backOn)}
          </p>
        )}
      </div>

      {waitingOrders > 0 && (
        <p className="text-p1">
          {waitingOrders === 1
            ? "1 order is waiting for your answer. It is"
            : `${waitingOrders} orders are waiting for your answer. They are`}{" "}
          still declined after 24 hours, so{" "}
          <Link href="/orders" className="text-copper font-medium underline">
            answer {waitingOrders === 1 ? "it" : "them"} first
          </Link>
          .
        </p>
      )}

      <form
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save(date);
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="back-on">Return date</Label>
          <Input
            id="back-on"
            type="date"
            className="h-11"
            min={format(addDays(new Date(), 1), API_DATE)}
            max={format(addYears(new Date(), 1), API_DATE)}
            value={date}
            onChange={(event) => setPicked(event.target.value)}
            aria-describedby="back-on-hint"
          />
          <p id="back-on-hint" className="text-muted-foreground text-p2">
            The first day you take orders again.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={saving || !date || date === backOn}>
            {backOn ? "Change date" : "Start vacation"}
          </Button>
          {backOn && (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => void save(null)}
            >
              End vacation
            </Button>
          )}
        </div>
      </form>
    </GlassCard>
  );
}
