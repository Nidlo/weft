import Link from "next/link";
import { Compass, Home, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

export default function NotFound() {
  return (
    <main className="bg-thread-mesh relative flex min-h-[80vh] flex-col items-center justify-center px-4 py-16">
      <GlassCard
        variant="solid"
        className="relative w-full max-w-md overflow-hidden p-8 text-center sm:p-10"
      >
        <div
          className="via-copper/40 pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent"
          aria-hidden
        />
        <div className="bg-copper/15 text-copper-soft ring-copper/30 mx-auto flex size-16 items-center justify-center rounded-2xl ring-1">
          <Compass className="h-7 w-7" aria-hidden />
        </div>
        <p
          className="text-display text-copper text-h0 mt-6 leading-none font-semibold tracking-tight tabular-nums"
          aria-hidden
        >
          404
        </p>
        <h1 className="text-display text-h3 mt-3 font-semibold tracking-tight">
          <span className="sr-only">404: </span>
          We can&apos;t find that page.
        </h1>
        <p className="text-muted-foreground text-p3 mt-3">
          The link may be broken or the page has moved. Pick a path below to get
          back on track.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg" className="flex-1 gap-2">
            <Link href="/">
              <Home className="h-4 w-4" aria-hidden />
              Go home
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="flex-1 gap-2">
            <Link href="/search">
              <Search className="h-4 w-4" aria-hidden />
              Browse designers
            </Link>
          </Button>
        </div>
      </GlassCard>
    </main>
  );
}
