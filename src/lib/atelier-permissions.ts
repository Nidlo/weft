/** What each atelier permission key lets a member do, in plain words. */
export const ATELIER_PERMISSION_LABELS: Record<string, string> = {
  view_orders: "See the atelier's orders",
  create_orders: "Create orders",
  assign_work: "Assign work to the team",
  see_price: "See prices",
  see_cost_book: "See the cost book",
  see_materials: "See materials",
  see_comments: "See comments",
  see_insights: "See insights",
  manage_finance: "Manage money and payouts",
  manage_members: "Invite and remove members",
  manage_roles: "Create and edit roles",
  manage_templates: "Edit production templates",
};

export function permissionLabel(key: string): string {
  return ATELIER_PERMISSION_LABELS[key] ?? key;
}
