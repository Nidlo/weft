import type { User } from "@/lib/stores/auth";

/**
 * Whether the app shows the designer screens: the user holds a designer
 * profile and is not acting as a client. Atelier contexts use the
 * designer screens too.
 */
export function actsAsDesigner(
  user: Pick<User, "isDesigner" | "activeContext"> | null | undefined
): boolean {
  return !!user?.isDesigner && user.activeContext !== "client";
}

/** The atelier id when the active context is an atelier, else null. */
export function activeAtelierId(
  user: Pick<User, "activeContext"> | null | undefined
): string | null {
  const value = user?.activeContext ?? "";
  return value.startsWith("organization:")
    ? value.slice("organization:".length)
    : null;
}
