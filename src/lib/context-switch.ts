import { apolloClient } from "@/lib/graphql/client";
import { SWITCH_CONTEXT } from "@/lib/graphql/mutations/auth";

/**
 * Act as another context, drop every cached query and reload on the
 * destination, so nothing from the previous context stays on screen.
 */
export async function switchContextAndReload(
  kind: string,
  id: string | null,
  destination = "/dashboard"
): Promise<void> {
  await apolloClient.mutate({
    mutation: SWITCH_CONTEXT,
    variables: { kind, id },
  });
  await apolloClient.clearStore();
  window.location.assign(destination);
}
