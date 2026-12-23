"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/stores/auth";
import { useMessagesStore } from "@/lib/stores/messages";
import { navItemsForUser } from "@/lib/nav/primary-nav";

export function MobileNav() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const unreadCount = useMessagesStore((s) => s.unreadCount);

  const navItems = navItemsForUser(user?.isDesigner);

  return (
    <nav
      className={cn(
        "border-border/50 fixed inset-x-0 bottom-0 z-50 border-t md:hidden",
        "bg-background/75 backdrop-blur-xl backdrop-saturate-150",
        "supports-backdrop-filter:bg-background/55",
        "pb-[env(safe-area-inset-bottom)]"
      )}
    >
      <div className="relative flex h-16 items-center justify-around px-2">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          const showBadge = item.href === "/messages" && unreadCount > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-p2 relative flex flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1.5",
                "focus-visible:ring-ring transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none focus-visible:ring-2",
                isActive
                  ? "text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <span
                className={cn(
                  "relative flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200",
                  isActive && "bg-primary text-primary-foreground"
                )}
              >
                <item.icon
                  className={cn("h-5 w-5", isActive && "stroke-2")}
                  strokeWidth={isActive ? 2 : 1.5}
                />
                {showBadge && (
                  <span className="bg-copper text-background ring-background absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold ring-2">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </span>
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
