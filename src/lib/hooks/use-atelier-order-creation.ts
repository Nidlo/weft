"use client";

import { useQuery } from "@apollo/client/react";

import { activeAtelierId } from "@/lib/context";
import { useFeature } from "@/lib/features";
import { ATELIER } from "@/lib/graphql/queries/atelier";
import type { User } from "@/lib/stores/auth";
import type { GqlAtelier } from "@/types/graphql";

/**
 * Whether the viewer may create orders in the atelier they act in: the
 * owner, or a member whose role has create_orders. `atelierId` is null
 * outside an atelier, where the designer rules apply instead.
 */
export function useAtelierOrderCreation(
  user: Pick<User, "activeContext"> | null | undefined
) {
  const atelierId = activeAtelierId(user);
  const teamProductionOn = useFeature("team_production");
  const { data, loading } = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id: atelierId },
    skip: !atelierId || !teamProductionOn,
  });
  const atelier = data?.atelier ?? null;
  const canCreate =
    teamProductionOn &&
    !!atelier &&
    (atelier.isOwner ||
      (atelier.viewerPermissions ?? []).includes("create_orders"));

  return {
    atelierId,
    atelier,
    canCreate,
    loading: !!atelierId && teamProductionOn && loading,
  };
}
