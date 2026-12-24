import {
  Home,
  Search,
  MessageSquare,
  User,
  ClipboardList,
  PencilRuler,
  type LucideIcon,
} from "lucide-react";
import type { User as AuthUser } from "@/lib/stores/auth";
import { actsAsDesigner } from "@/lib/context";

export interface PrimaryNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const clientNavItems: PrimaryNavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/drafts", label: "Drafts", icon: PencilRuler },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/profile", label: "Profile", icon: User },
];

// Earnings lives under Profile (Settings -> Earnings). Designers and
// clients share the nav shape; Profile is the entry point to anything
// role-specific.
export const designerNavItems: PrimaryNavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/drafts", label: "Drafts", icon: PencilRuler },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/profile", label: "Profile", icon: User },
];

export function navItemsForUser(
  user: Pick<AuthUser, "isDesigner" | "activeContext"> | null | undefined
): PrimaryNavItem[] {
  return actsAsDesigner(user) ? designerNavItems : clientNavItems;
}
