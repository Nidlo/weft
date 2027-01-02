"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { serverErrorMessage } from "@/lib/graphql/error-code";
import {
  SET_ATELIER_SAVED,
  SET_DESIGNER_SAVED,
} from "@/lib/graphql/mutations/saved-profile";
import {
  SAVED_PROFILE_IDS,
  SAVED_PROFILES,
} from "@/lib/graphql/queries/saved-profile";
import { useAuthStore } from "@/lib/stores/auth";
import type { SavedProfileIdsData, SavedProfilesData } from "@/types/graphql";

export type SavedProfileKind = "designer" | "atelier";

const SAVE_FAILED = "Couldn't update your saved list. Try again.";

/** One cached list of ids answers for every heart on the page. */
function useSavedIds() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery<SavedProfileIdsData>(SAVED_PROFILE_IDS, {
    skip: !isAuthenticated,
    fetchPolicy: "cache-first",
  });
}

/**
 * Whether the viewer saved this designer or atelier, and a way to change it.
 * The change shows at once and is undone if the server refuses it.
 */
export function useSavedProfile(kind: SavedProfileKind, id: string) {
  const { data, loading } = useSavedIds();
  const [mutate, { loading: saving }] = useMutation(
    kind === "designer" ? SET_DESIGNER_SAVED : SET_ATELIER_SAVED
  );

  const setSaved = async (saved: boolean) => {
    try {
      await mutate({
        variables: { id, saved },
        optimisticResponse: {
          [kind === "designer" ? "setDesignerSaved" : "setAtelierSaved"]: saved,
        },
        update: (cache) => {
          cache.updateQuery<SavedProfileIdsData>(
            { query: SAVED_PROFILE_IDS },
            (current) => {
              const others = (current?.savedProfileIds ?? []).filter(
                (savedId) => savedId !== id
              );
              return { savedProfileIds: saved ? [...others, id] : others };
            }
          );
        },
      });
    } catch (error) {
      toast.error(serverErrorMessage(error, SAVE_FAILED));
    }
  };

  return {
    isSaved: data?.savedProfileIds.includes(id) ?? false,
    loading,
    saving,
    setSaved,
  };
}

/** The viewer's saved designers and ateliers, minus any just removed. */
export function useSavedProfiles({ skip = false }: { skip?: boolean } = {}) {
  const ids = useSavedIds().data?.savedProfileIds;
  const { data, loading, error, refetch } = useQuery<SavedProfilesData>(
    SAVED_PROFILES,
    {
      skip,
      fetchPolicy: "cache-and-network",
      notifyOnNetworkStatusChange: true,
    }
  );
  const isStillSaved = ({ id }: { id: string }) => ids?.includes(id) ?? true;

  return {
    designers: data?.savedProfiles.designers.filter(isStillSaved) ?? [],
    ateliers: data?.savedProfiles.ateliers.filter(isStillSaved) ?? [],
    loading,
    error,
    refetch,
  };
}
