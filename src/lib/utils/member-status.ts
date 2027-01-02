import { dayAndMonth } from "@/lib/utils/vacation";
import type { GqlAtelierMember } from "@/types/graphql";

type Status = Pick<GqlAtelierMember, "availability" | "awayUntil">;

/** "Busy", "Away until 5 Jan", or null when the member is free. */
export function memberStatus(member: Status): string | null {
  if (member.availability === "busy") return "Busy";
  if (member.availability === "away") {
    if (!member.awayUntil) return "Away";
    return `Away until ${dayAndMonth(member.awayUntil)}`;
  }
  return null;
}

/** Skill names for the given slugs, in the member's order. */
export function skillNames(
  slugs: string[],
  specializations: { slug: string; name: string }[]
): string[] {
  const names = new Map(specializations.map((s) => [s.slug, s.name]));
  return slugs.map((slug) => names.get(slug) ?? slug);
}
