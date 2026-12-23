import { CombinedGraphQLErrors } from "@apollo/client/errors";

/**
 * Extract the `extensions.code` from the first GraphQL error in a thrown
 * mutation/query rejection. Returns null when the thrown thing isn't a
 * structured GraphQL error or when no error in the bundle carries a code.
 *
 * Used to branch on server-side soft-error codes (e.g. DEPOSIT_NOT_PAID)
 * without string-matching the message text - which is brittle and breaks
 * the moment a backend dev rewords the copy.
 */
export function extractErrorCode(error: unknown): string | null {
  if (!CombinedGraphQLErrors.is(error)) return null;
  for (const gqlError of error.errors) {
    const code = gqlError.extensions?.code;
    if (typeof code === "string") return code;
  }
  return null;
}

/**
 * Pull the most user-facing message out of an Apollo mutation/query
 * rejection. Prefers a Laravel validation message (which Lighthouse nests
 * under `extensions.validation`) over the generic top-level message, falls
 * back to network-error / generic-Error messages, and finally to a friendly
 * default so callers never have to show "[object Object]" to a user (S-13).
 */
export function extractErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (CombinedGraphQLErrors.is(error)) {
    for (const gqlError of error.errors) {
      const validation = gqlError.extensions?.validation;
      if (validation && typeof validation === "object") {
        for (const messages of Object.values(
          validation as Record<string, unknown>
        )) {
          if (Array.isArray(messages) && typeof messages[0] === "string") {
            return messages[0];
          }
        }
      }
    }
    const first = error.errors[0]?.message;
    if (typeof first === "string" && first.length > 0) return first;
  }
  if (error instanceof Error && error.message) {
    // Strip Apollo's noisy "ApolloError: " / "Network error: " prefixes.
    const cleaned = error.message.replace(
      /^(ApolloError|Network error):\s*/i,
      ""
    );
    if (cleaned.length > 0) return cleaned;
  }
  return fallback;
}

/**
 * Message for a sign-in failure: the server's own (already user-safe) text
 * for a GraphQL error, the fallback for anything else, so a network or
 * runtime error never reaches the screen.
 */
export function serverErrorMessage(error: unknown, fallback: string): string {
  return CombinedGraphQLErrors.is(error)
    ? extractErrorMessage(error, fallback)
    : fallback;
}
