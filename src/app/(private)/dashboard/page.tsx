"use client";

import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Eye,
  Plus,
  Ruler,
  Scissors,
  Search,
  Share2,
  Star,
  TrendingUp,
  User as UserIcon,
  type LucideIcon,
} from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { ThreadDivider } from "@/components/ui/thread-divider";
import { Compass, Sparkles } from "lucide-react";
import { useOrders } from "@/lib/hooks/use-orders";
import { OrderCard } from "@/components/order/order-card";
import { ShareButtons } from "@/components/shared/share-buttons";
import { DesignerEarningsPanel } from "@/components/earnings/designer-earnings-panel";
import { ACTIVE_STATUSES } from "@/lib/utils/order";
import { cn } from "@/lib/utils";
import type { User as AuthUser } from "@/lib/stores/auth";
import { actsAsDesigner } from "@/lib/context";

interface QuickAction {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

const CLIENT_ACTIONS: QuickAction[] = [
  {
    href: "/search",
    icon: Search,
    title: "Find a designer",
    description: "Browse talented tailors and seamstresses near you.",
  },
  {
    href: "/measurements",
    icon: Ruler,
    title: "Body Vault",
    description: "Save your measurements for faster ordering.",
  },
  {
    href: "/orders",
    icon: ClipboardList,
    title: "My orders",
    description: "Track your garment orders and progress.",
  },
  {
    href: "/profile",
    icon: UserIcon,
    title: "My profile",
    description: "Manage your account and preferences.",
  },
];

const CLIENT_STEPS = [
  {
    icon: Compass,
    title: "Find a designer",
    body: "Search by craft, location, or price range.",
  },
  {
    icon: Sparkles,
    title: "Submit your blueprint",
    body: "Specify garment details, measurements, and budget.",
  },
  {
    icon: Ruler,
    title: "Track production",
    body: "Follow every stitch from cutting to delivery.",
  },
];

function ClientDashboard({ firstName }: { firstName: string | null }) {
  const { orders, loading, error } = useOrders(undefined, 1);
  const isNewClient = !loading && !error && orders.length === 0;

  return (
    <div className="space-y-12">
      <Greeting
        eyebrow="Your Nidlo"
        title={`Welcome${firstName ? `, ${firstName}` : ""}.`}
        subtitle="Find the perfect designer for your next outfit."
      />

      <section>
        <SectionHeader eyebrow="Get started" title="Quick actions" />
        <div
          data-tour-id="dashboard.actions"
          className="grid gap-3 sm:grid-cols-2"
        >
          {CLIENT_ACTIONS.map((action) => (
            <QuickActionCard key={action.href} action={action} />
          ))}
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow="The Nidlo way"
          title="Three steps from idea to wardrobe."
        />
        <ThreadDivider tone="copper" className="mb-8" />
        <div className="grid gap-4 sm:grid-cols-3">
          {CLIENT_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <GlassCard
                key={step.title}
                variant="solid"
                className="flex flex-col gap-3 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-secondary text-foreground flex size-10 items-center justify-center rounded-lg">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <span className="text-display text-muted-foreground text-h3 font-semibold tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="text-display text-h4 font-semibold">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-p1 leading-relaxed text-pretty">
                  {step.body}
                </p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {isNewClient && (
        <GlassCard
          variant="solid"
          className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2 className="text-display text-h3 font-semibold">
              Start your first commission.
            </h2>
            <p className="text-muted-foreground text-p1 mt-1">
              Pick a designer, share your idea and measurements, and follow it
              to delivery.
            </p>
          </div>
          <Button asChild size="lg" className="shrink-0">
            <Link href="/search">Start a commission</Link>
          </Button>
        </GlassCard>
      )}
    </div>
  );
}

const DESIGNER_ACTIONS: QuickAction[] = [
  {
    href: "/orders/new",
    icon: Plus,
    title: "Create order",
    description: "Add an order for a walk-in client.",
  },
  {
    href: "/orders",
    icon: ClipboardList,
    title: "My orders",
    description: "View and manage incoming orders.",
  },
  {
    href: "/profile",
    icon: UserIcon,
    title: "My profile",
    description: "Update your portfolio and settings.",
  },
];

function DesignerDashboard({ user }: { user: AuthUser }) {
  const firstName = user.firstName;
  const slug = user.designerProfile?.slug;
  const viewsThisWeek = user.designerProfile?.profileViewsThisWeek ?? 0;
  const viewsTotal = user.designerProfile?.profileViewsCount ?? 0;
  const ratingAvg = user.designerProfile?.ratingAvg ?? 0;
  const totalReviews = user.designerProfile?.totalReviews ?? 0;
  const reviewsHref = slug ? `/designer/${slug}#reviews` : null;
  const profileUrl = slug
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/designer/${slug}`
    : "";
  const { orders } = useOrders(undefined, 5);
  const activeOrders = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const pendingOrders = orders.filter((o) => o.status === "pending");

  return (
    <div className="space-y-12">
      <Greeting
        eyebrow="Designer dashboard"
        title={`Welcome${firstName ? `, ${firstName}` : ""}.`}
        subtitle="Track orders, grow your reputation, get paid."
      />

      {/* Stats grid */}
      <div className="grid gap-3 sm:grid-cols-3">
        <DesignerStat
          icon={ClipboardList}
          label="Active orders"
          value={`${activeOrders.length}`}
          accent={
            pendingOrders.length > 0 ? (
              <Badge variant="warning" className="text-p2 font-semibold">
                {pendingOrders.length} pending
              </Badge>
            ) : null
          }
        />
        <DesignerStat
          icon={Star}
          label="Rating"
          value={totalReviews > 0 ? ratingAvg.toFixed(1) : "-"}
          href={reviewsHref}
          accent={
            totalReviews > 0 ? (
              <span className="text-muted-foreground text-p2 tracking-[0.12em] uppercase">
                <span className="text-foreground font-semibold tabular-nums">
                  {totalReviews}
                </span>{" "}
                review{totalReviews !== 1 ? "s" : ""}
              </span>
            ) : (
              <span className="text-muted-foreground text-p2 tracking-[0.12em] uppercase">
                No reviews yet
              </span>
            )
          }
        />
        <DesignerStat
          icon={TrendingUp}
          label="Profile views"
          value={`${viewsTotal}`}
          accent={
            <span className="text-muted-foreground text-p2 tracking-[0.12em] uppercase">
              <span className="text-foreground font-semibold tabular-nums">
                {viewsThisWeek}
              </span>{" "}
              this week
            </span>
          }
        />
      </div>

      {/* Earnings panel */}
      <DesignerEarningsPanel />

      {/* Profile completeness - hidden once the designer has done
          everything in their control (90+ = avatar + bio + portfolio
          + specs + pricing + city; the remaining 10 is the first
          delivered-order bonus which the designer can't force). */}
      <ProfileCompletenessSection user={user} />

      {/* Share your profile */}
      {slug && (
        <section>
          <SectionHeader
            eyebrow="Reach"
            title="Share your profile."
            action={<Share2 className="text-copper size-4" aria-hidden />}
          />
          <GlassCard variant="solid" className="space-y-4 p-6">
            <div className="border-border bg-background/60 flex items-center gap-2 rounded-lg border px-3 py-2.5">
              <Eye
                className="text-muted-foreground size-4 shrink-0"
                aria-hidden
              />
              <span className="text-foreground/80 text-p1 truncate font-mono">
                {profileUrl.replace(/^https?:\/\//, "")}
              </span>
            </div>
            {viewsThisWeek > 0 && (
              <p className="text-muted-foreground text-p1">
                Viewed{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  {viewsThisWeek}
                </span>{" "}
                time{viewsThisWeek !== 1 ? "s" : ""} this week
              </p>
            )}
            <ShareButtons
              url={profileUrl}
              title={user.fullName ?? "My Profile"}
            />
            <p className="text-muted-foreground text-p2">
              Share your profile to attract more clients.
            </p>
          </GlassCard>
        </section>
      )}

      {/* Recent orders */}
      {orders.length > 0 && (
        <section>
          <SectionHeader
            eyebrow="In flight"
            title="Recent orders"
            action={
              <Link
                href="/orders"
                className="text-foreground/80 hover:text-foreground text-p1 focus-visible:ring-ring focus-visible:ring-offset-background inline-flex min-h-11 items-center gap-1 rounded-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              >
                View all
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            }
          />
          <div className="space-y-2">
            {orders.slice(0, 3).map((order) => (
              <OrderCard
                key={order.id}
                order={order as Parameters<typeof OrderCard>[0]["order"]}
                viewAs="designer"
              />
            ))}
          </div>
        </section>
      )}

      {/* Quick actions */}
      <section>
        <SectionHeader eyebrow="Tools" title="Quick actions" />
        <div
          data-tour-id="dashboard.actions"
          className="grid gap-3 sm:grid-cols-3"
        >
          {DESIGNER_ACTIONS.map((action) => (
            <QuickActionCard key={action.href} action={action} />
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * Threshold above which the completeness section disappears. Equals
 * the sum of every weight a designer can directly influence
 * (avatar + bio + portfolio + specializations + pricing + city = 90).
 * The remaining 10 points come from the first delivered order, which
 * the designer can't make happen by editing their profile - so the
 * banner shouldn't keep nagging them about it.
 */
const PROFILE_COMPLETE_THRESHOLD = 90;

interface ChecklistItem {
  key: string;
  label: string;
  href: string;
}

/**
 * Friendly copy + direct action for each item the backend's checklist
 * can mark false. `ordersCompleted` deliberately omitted: it isn't
 * actionable from the edit page, and at >= 90 the section hides
 * entirely anyway.
 */
const CHECKLIST_ITEMS: ChecklistItem[] = [
  { key: "avatar", label: "Add a profile photo", href: "/profile/edit" },
  { key: "bio", label: "Write a short bio", href: "/profile/edit" },
  {
    key: "portfolio",
    label: "Upload at least three portfolio images",
    href: "/profile/edit",
  },
  {
    key: "specializations",
    label: "Pick your specializations",
    href: "/profile/edit",
  },
  { key: "pricing", label: "Set your price range", href: "/profile/edit" },
  { key: "city", label: "Add your city", href: "/profile/edit" },
];

function ProfileCompletenessSection({ user }: { user: AuthUser }) {
  const score = user.designerProfile?.profileCompleteness ?? 0;
  const checklist = user.designerProfile?.profileCompletenessChecklist ?? null;

  if (score >= PROFILE_COMPLETE_THRESHOLD) return null;

  // Filter to the items the designer actually hasn't done. If the
  // checklist field is missing for some reason (older deploy, query
  // race), fall back to showing every item rather than the empty
  // state - better to over-prompt than misleadingly say "all done".
  const missing = checklist
    ? CHECKLIST_ITEMS.filter((item) => !checklist[item.key])
    : CHECKLIST_ITEMS;

  return (
    <section>
      <SectionHeader eyebrow="Reputation" title="Complete your profile." />
      <GlassCard variant="solid" className="p-6">
        <p className="text-muted-foreground text-p1 leading-relaxed">
          A few quick things will help clients find and trust you.
        </p>
        <div
          className="bg-border mt-4 h-1.5 w-full overflow-hidden rounded-full"
          aria-hidden
        >
          <div
            className="bg-copper h-full transition-[width] duration-500 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
          />
        </div>
        <p className="text-muted-foreground text-p2 mt-2 font-semibold tracking-[0.12em] uppercase">
          <span className="text-foreground tabular-nums">{score}</span>
          {" / 100 complete"}
        </p>

        {missing.length > 0 && (
          <ul className="mt-5 space-y-2">
            {missing.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="group hover:bg-card focus-visible:ring-ring focus-visible:ring-offset-background flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                >
                  <span className="text-foreground text-p1 font-medium">
                    {item.label}
                  </span>
                  <ArrowRight
                    className="text-muted-foreground group-hover:text-copper size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </section>
  );
}

interface GreetingProps {
  eyebrow: string;
  title: string;
  subtitle: string;
}

function Greeting({ eyebrow, title, subtitle }: GreetingProps) {
  return (
    <header data-tour-id="dashboard.greeting">
      <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
        {eyebrow}
      </p>
      <h1 className="text-display text-h1 mt-2 text-balance">{title}</h1>
      <p className="text-muted-foreground text-p1 sm:text-p3 mt-2 max-w-2xl text-pretty">
        {subtitle}
      </p>
    </header>
  );
}

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
}

function SectionHeader({ eyebrow, title, action }: SectionHeaderProps) {
  return (
    <header className="mb-5 flex items-end justify-between gap-3">
      <div>
        <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
          {eyebrow}
        </p>
        <h2 className="text-display text-h3 mt-1.5">{title}</h2>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

function QuickActionCard({ action }: { action: QuickAction }) {
  const Icon = action.icon;
  return (
    <Link
      href={action.href}
      className="group focus-visible:ring-ring focus-visible:ring-offset-background block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <GlassCard
        variant="solid"
        interactive
        glow="copper"
        className="flex h-full items-start gap-4 p-5"
      >
        <span
          className={cn(
            "bg-secondary text-foreground flex size-11 shrink-0 items-center justify-center rounded-lg",
            "group-hover:bg-foreground group-hover:text-background transition-colors duration-200"
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-display text-h4 font-semibold">{action.title}</h3>
          <p className="text-muted-foreground text-p1 mt-1 leading-relaxed">
            {action.description}
          </p>
        </div>
        <ArrowRight
          className="text-muted-foreground group-hover:text-copper mt-1 size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden
        />
      </GlassCard>
    </Link>
  );
}

interface DesignerStatProps {
  icon: LucideIcon;
  label: string;
  value: string;
  accent?: React.ReactNode;
  /**
   * Optional deep-link. When set, the tile wraps in a Link so the
   * designer can drill in (e.g. Rating -> their public review list).
   * Null disables the link cleanly while keeping the same JSX shape.
   */
  href?: string | null;
}

function DesignerStat({
  icon: Icon,
  label,
  value,
  accent,
  href,
}: DesignerStatProps) {
  const card = (
    <GlassCard
      variant="solid"
      interactive={!!href}
      glow={href ? "copper" : undefined}
      className="p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Icon className="text-copper size-4" aria-hidden />
        <span className="text-muted-foreground text-p2 font-semibold tracking-[0.12em] uppercase">
          {label}
        </span>
      </div>
      <p className="text-h0 mt-3 tabular-nums">{value}</p>
      <div className="mt-2 min-h-6">{accent}</div>
    </GlassCard>
  );

  if (!href) return card;

  return (
    <Link
      href={href}
      className="focus-visible:ring-ring focus-visible:ring-offset-background block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      aria-label={`${label}, ${value}. View all reviews`}
    >
      {card}
    </Link>
  );
}

export default function DashboardPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });

  if (!isReady || !user) {
    return <DashboardSkeleton />;
  }

  return (
    <AppShell>
      {actsAsDesigner(user) ? (
        <DesignerDashboard user={user} />
      ) : (
        <ClientDashboard firstName={user.firstName} />
      )}
    </AppShell>
  );
}
