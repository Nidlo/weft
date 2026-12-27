import type { GqlAtelierActivity } from "@/types/graphql";

const ORDER_PART: Record<string, string> = {
  see_price: "the price",
  see_cost_book: "the cost book",
  see_materials: "materials",
  see_comments: "comments",
};

/** One plain sentence for an access change. */
export function describeActivity(entry: GqlAtelierActivity): string {
  const actor = entry.actorName ?? "Someone";
  const member = entry.memberName ?? "a former member";
  const role = entry.roleName ?? "a role";

  switch (entry.action) {
    case "member_role_changed":
      return entry.oldRole
        ? `${actor} changed ${member}'s role from ${entry.oldRole} to ${entry.newRole ?? "another role"}`
        : `${actor} gave ${member} the role ${entry.newRole ?? "another role"}`;
    case "role_created":
      return `${actor} created the role ${role}`;
    case "role_updated":
      return `${actor} edited the role ${role}`;
    case "role_deleted":
      return `${actor} deleted the role ${role}`;
    case "order_permission_changed": {
      const part = ORDER_PART[entry.permission ?? ""] ?? "a detail";
      if (entry.allowed === null) {
        return `${actor} reset ${part} for ${member} on an order to the role default`;
      }
      return `${actor} ${entry.allowed ? "showed" : "hid"} ${part} ${entry.allowed ? "to" : "from"} ${member} on an order`;
    }
    case "ownership_transferred":
      return `${actor} gave the atelier to ${member}`;
    case "member_invited":
      return `${actor} invited someone as ${entry.newRole ?? "a member"}`;
    case "member_joined":
      return `${actor} joined`;
    case "member_left":
      return `${actor} left`;
    case "member_removed":
      return `${actor} removed ${member}`;
  }
}
