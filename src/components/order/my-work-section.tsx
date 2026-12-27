"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client/react";

import { useFeature } from "@/lib/features";
import { MY_WORK } from "@/lib/graphql/queries/order";
import { getStatusConfig } from "@/lib/utils/order";
import type { GqlMyWorkItem } from "@/types/graphql";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";

/**
 * The atelier orders the viewer has been given, with their instructions.
 * Renders nothing outside an atelier or when they have none.
 */
export function MyWorkSection({ atelierId }: { atelierId: string | null }) {
  const teamProductionOn = useFeature("team_production");
  const { data } = useQuery<{ myWork: GqlMyWorkItem[] }>(MY_WORK, {
    skip: !atelierId || !teamProductionOn,
    fetchPolicy: "cache-and-network",
  });
  const work = data?.myWork ?? [];
  if (work.length === 0) return null;

  return (
    <section aria-labelledby="my-work-heading">
      <h2
        id="my-work-heading"
        className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase"
      >
        My work
      </h2>
      <ul className="mt-3 space-y-3">
        {work.map((item) => {
          const status = getStatusConfig(item.order.status);
          const garment = (
            item.order.blueprint?.garment_type ?? "Garment"
          ).replace(/_/g, " ");
          return (
            <li key={item.id}>
              <Link
                href={`/orders/${item.order.id}`}
                className="focus-visible:ring-ring block rounded-xl focus:outline-none focus-visible:ring-2"
              >
                <GlassCard variant="solid" className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-p1 font-semibold capitalize">
                      {garment}
                    </p>
                    <Badge variant={status.tone}>{status.label}</Badge>
                  </div>
                  <p className="text-muted-foreground text-p2 mt-1 line-clamp-2">
                    {item.instructions}
                  </p>
                </GlassCard>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
