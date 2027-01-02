"use client";

import { useQuery } from "@apollo/client/react";

import { activeAtelierId } from "@/lib/context";
import { useFeature } from "@/lib/features";
import { ATELIER } from "@/lib/graphql/queries/atelier";
import type { User } from "@/lib/stores/auth";
import type { GqlAtelier } from "@/types/graphql";

/**
 * Whether the viewer holds a team-production permission in the atelier
 * they act in: the owner holds every one. `atelierId` is null outside an
 * atelier, where the designer rules apply instead.
 */
export function useAtelierPermission(
  user: Pick<User, "activeContext"> | null | undefined,
  permission: "create_orders" | "assign_work"
) {
  const atelierId = activeAtelierId(user);
  const teamProductionOn = useFeature("team_production");
  const { data, loading } = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id: atelierId },
    skip: !atelierId || !teamProductionOn,
  });
  const atelier = data?.atelier ?? null;
  const allowed =
    teamProductionOn &&
    !!atelier &&
    (atelier.isOwner || (atelier.viewerPermissions ?? []).includes(permission));

  return {
    atelierId,
    atelier,
    allowed,
    loading: !!atelierId && teamProductionOn && loading,
  };
}
