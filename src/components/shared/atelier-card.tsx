import Link from "next/link";
import { MapPin } from "lucide-react";

import { SaveButton } from "@/components/shared/save-button";
import { GlassCard } from "@/components/ui/glass-card";
import type { GqlSavedAtelier } from "@/types/graphql";

export function AtelierCard({ atelier }: { atelier: GqlSavedAtelier }) {
  return (
    <div className="relative">
      <Link
        href={`/a/${atelier.slug}`}
        className="group focus-visible:ring-ring focus-visible:ring-offset-background block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        <GlassCard variant="solid" interactive glow="copper" className="p-5">
          <div className="flex items-center gap-4">
            {atelier.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- ImageKit URL, already sized by the CDN
              <img
                src={atelier.logoUrl}
                alt=""
                className="size-14 rounded-xl object-cover"
              />
            ) : (
              <div className="bg-secondary size-14 rounded-xl" aria-hidden />
            )}
            <div className="min-w-0 flex-1 pr-9">
              <h3 className="text-display text-h3 truncate">{atelier.name}</h3>
              {atelier.city && (
                <p className="text-p1 text-muted-foreground mt-0.5 flex items-center gap-1">
                  <MapPin className="size-3" aria-hidden />
                  <span className="truncate">{atelier.city}</span>
                </p>
              )}
            </div>
          </div>
        </GlassCard>
      </Link>
      <SaveButton
        kind="atelier"
        id={atelier.id}
        name={atelier.name}
        className="absolute top-2 right-2"
      />
    </div>
  );
}
