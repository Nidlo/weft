import type { GqlAtelierMember } from "@/types/graphql";

type Status = Pick<GqlAtelierMember, "availability" | "awayUntil">;

/** "Busy", "Away until 5 Jan", or null when the member is free. */
export function memberStatus(member: Status): string | null {
  if (member.availability === "busy") return "Busy";
  if (member.availability === "away") {
    if (!member.awayUntil) return "Away";
    const date = new Date(`${member.awayUntil}T00:00:00`).toLocaleDateString(
      "en-GB",
      { day: "numeric", month: "short" }
    );
    return `Away until ${date}`;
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
