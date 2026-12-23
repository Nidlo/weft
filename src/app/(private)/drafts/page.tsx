"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useBlueprintDrafts } from "@/lib/hooks/use-blueprint-drafts";
import { useSearchClients } from "@/lib/hooks/use-orders";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DraftCard } from "@/components/draft/draft-card";
import type { DraftParty } from "@/types/graphql";

export default function DraftsPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const { drafts, loading } = useBlueprintDrafts();
  const router = useRouter();
  const { searchClients, results, loading: searching } = useSearchClients();
  const [pitchOpen, setPitchOpen] = useState(false);
  const [q, setQ] = useState("");

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="space-y-6">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  const viewAs: DraftParty = user.isDesigner ? "designer" : "client";

  return (
    <AppShell>
      <div className="space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
              Collaborate before you commit
            </p>
            <h1 className="text-display text-h1 mt-2">Blueprint drafts</h1>
            <p className="text-p1 text-muted-foreground mt-2">
              Brainstorm a design back and forth. Nothing becomes an order until
              both sides agree and you convert it.
            </p>
          </div>
          {viewAs === "designer" && (
            <Button
              size="lg"
              aria-expanded={pitchOpen}
              aria-controls="pitch-panel"
              onClick={() => setPitchOpen((v) => !v)}
            >
              Pitch a design
            </Button>
          )}
        </header>

        {pitchOpen && viewAs === "designer" && (
          <div
            id="pitch-panel"
            className="bg-card border-border space-y-3 rounded-xl border p-4"
          >
            <p className="text-p1 font-medium">Pitch a design to a client</p>
            <Field htmlFor="pitch-client-search" label="Search a client">
              <Input
                type="search"
                placeholder="Name or phone"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  searchClients(e.target.value);
                }}
                className="h-11"
              />
            </Field>
            <p className="text-p2 text-muted-foreground" aria-live="polite">
              {searching ? "Searching..." : ""}
            </p>
            <ul className="divide-border divide-y">
              {results.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="text-p1 hover:bg-muted/50 focus-visible:ring-ring flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left outline-none focus-visible:ring-2"
                    onClick={() =>
                      router.push(`/blueprint?pitchClient=${c.id}`)
                    }
                  >
                    <span>{c.fullName ?? c.phone ?? "Client"}</span>
                    <span className="text-p2 text-muted-foreground shrink-0">
                      Start a pitch
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {loading && drafts.length === 0 ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : drafts.length === 0 ? (
          <p className="text-p1 text-muted-foreground border-border rounded-xl border border-dashed px-6 py-12 text-center">
            No drafts yet.{" "}
            {viewAs === "client"
              ? "Start a blueprint and choose Save as draft to brainstorm with a designer."
              : "Pitch a design to a client to get started."}
          </p>
        ) : (
          <div className="space-y-3">
            {drafts.map((d) => (
              <DraftCard key={d.id} draft={d} viewAs={viewAs} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
