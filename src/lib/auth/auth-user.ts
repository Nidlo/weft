import { apolloClient } from "@/lib/graphql/client";
import { ME_QUERY } from "@/lib/graphql/queries/auth";
import { useAuthStore, type User } from "@/lib/stores/auth";
import { filterTourProgress } from "@/lib/tour/filter-progress";
import { useTourStore } from "@/lib/tour/use-tour";
import type {
  GqlDesignerProfileSummary,
  GqlUser,
  MeData,
} from "@/types/graphql";

type MeUser = GqlUser & { designerProfile?: GqlDesignerProfileSummary | null };

/**
 * The one place a server user becomes the signed-in user in the store.
 * Every field the app reads later (impersonation banner, terms re-accept,
 * designer profile) is copied here, so no sign-in path can drop one.
 * Fields the source payload did not select are left as they were.
 */
export function meToAuthUser(me: MeUser, previous?: User | null): User {
  return {
    ...previous,
    id: me.id,
    firstName: me.firstName,
    lastName: me.lastName,
    otherNames: me.otherNames,
    fullName: me.fullName,
    heightCm: me.heightCm,
    phone: me.phone ?? "",
    email: me.email,
    emailVerifiedAt:
      me.emailVerifiedAt !== undefined
        ? me.emailVerifiedAt
        : previous?.emailVerifiedAt,
    avatarUrl: me.avatarUrl,
    city: me.city,
    region: me.region,
    countryCode: me.countryCode,
    locationLat: me.locationLat,
    locationLng: me.locationLng,
    addressLine: me.addressLine,
    postalCode: me.postalCode,
    formattedAddress: me.formattedAddress,
    isVerified: me.isVerified,
    isDesigner: me.isDesigner,
    isOnboarded: me.isOnboarded,
    hasVerifiedWalletAccount: me.hasVerifiedWalletAccount,
    termsAcceptedVersion: me.termsAcceptedVersion,
    isImpersonated: me.isImpersonated ?? previous?.isImpersonated ?? false,
    impersonatorEmail:
      me.impersonatorEmail ?? previous?.impersonatorEmail ?? null,
    isClient: me.isClient ?? previous?.isClient,
    activeContext: me.activeContext ?? previous?.activeContext ?? null,
    features: me.features ?? previous?.features ?? [],
    designerProfile:
      me.designerProfile !== undefined
        ? me.designerProfile
        : (previous?.designerProfile ?? null),
  };
}

/**
 * Re-read the signed-in user from the server. Called after sign-in so
 * fields the sign-in payload does not carry are filled in at once rather
 * than on the next page load.
 */
export async function refreshAuthUser(): Promise<User | null> {
  const { data } = await apolloClient.query<MeData>({
    query: ME_QUERY,
    fetchPolicy: "network-only",
  });
  if (!data?.me) return null;

  const store = useAuthStore.getState();
  const user = meToAuthUser(data.me, store.user);
  store.setUser(user);
  useTourStore.getState().hydrate(filterTourProgress(data.me.tourProgress));

  return user;
}
