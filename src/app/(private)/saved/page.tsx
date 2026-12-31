"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import { AppShell } from "@/components/layout/app-shell";
import { AtelierCard } from "@/components/shared/atelier-card";
import { DesignerCard } from "@/components/shared/designer-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useSavedProfiles } from "@/lib/hooks/use-saved-profiles";

export default function SavedPage() {
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const { designers, ateliers, loading, error, refetch } = useSavedProfiles({
    skip: !isReady,
  });
  const isEmpty = designers.length === 0 && ateliers.length === 0;

  return (
    <AppShell>
      <div className="space-y-7">
        <header>
          <h1 className="text-display text-h1">Saved</h1>
          <p className="text-p1 text-muted-foreground mt-2">
            Designers and ateliers you want to come back to.
          </p>
        </header>

        {isEmpty && (!isReady || loading) ? (
          <div className="space-y-3" role="status" aria-label="Loading saved">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
        ) : isEmpty && error ? (
          <Notice text="We couldn't load your saved list.">
            <Button variant="outline" onClick={() => void refetch()}>
              Try again
            </Button>
          </Notice>
        ) : isEmpty ? (
          <Notice text="Nothing saved yet. Tap the heart on a designer or atelier to keep them here.">
            <Button asChild>
              <Link href="/search">Find a designer</Link>
            </Button>
          </Notice>
        ) : (
          <>
            {designers.length > 0 && (
              <SavedSection title="Designers">
                {designers.map((designer) => (
                  <DesignerCard key={designer.id} designer={designer} />
                ))}
              </SavedSection>
            )}
            {ateliers.length > 0 && (
              <SavedSection title="Ateliers">
                {ateliers.map((atelier) => (
                  <AtelierCard key={atelier.id} atelier={atelier} />
                ))}
              </SavedSection>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function SavedSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-display text-h2">{title}</h2>
      {children}
    </section>
  );
}

function Notice({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="border-border bg-card flex flex-col items-center gap-4 rounded-xl border p-8 text-center">
      <p className="text-p1 text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}
