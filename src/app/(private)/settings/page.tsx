"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  Download,
  Info,
  ListOrdered,
  Palmtree,
  Scissors,
  Shirt,
  ShieldCheck,
  Smartphone,
  Trash2,
  type LucideIcon,
} from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/ui/glass-card";
import { MenuItem } from "@/components/ui/menu-item";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePreferencesStore,
  type ImageQuality,
} from "@/lib/stores/preferences";
import { cn } from "@/lib/utils";

interface Tile {
  href: string;
  icon: LucideIcon;
  label: string;
  description: string;
  designerOnly?: boolean;
}

const TILES: Tile[] = [
  {
    href: "/notifications/preferences",
    icon: Bell,
    label: "Notifications",
    description: "Email, SMS, and push preferences",
  },
  {
    href: "/settings/messaging",
    icon: Smartphone,
    label: "Phone & messaging apps",
    description: "Verify your phone, connect Telegram or WhatsApp",
  },
  {
    href: "/settings/privacy",
    icon: ShieldCheck,
    label: "Privacy",
    description: "Cookies, tracking, and how we handle your data",
  },
  {
    href: "/#about",
    icon: Info,
    label: "About Nidlo",
    description: "What we're building and why",
  },
];

const BECOME_DESIGNER_TILE: Tile = {
  href: "/settings/become-designer",
  icon: Scissors,
  label: "Become a designer",
  description: "Take orders, same login",
};

const STAGE_TEMPLATES_TILE: Tile = {
  href: "/settings/stage-templates",
  icon: ListOrdered,
  label: "Stage templates",
  description: "How your orders move from fabric to ready",
};

const VACATION_TILE: Tile = {
  href: "/settings/vacation",
  icon: Palmtree,
  label: "Vacation mode",
  description: "Pause new orders until you're back",
};

const SET_UP_CLIENT_TILE: Tile = {
  href: "/onboarding/client",
  icon: Shirt,
  label: "Set up client profile",
  description: "Order from other designers, same login",
};

const DATA_EXPORT_TILE: Tile = {
  href: "/settings/privacy#export-data",
  icon: Download,
  label: "Export my data",
  description: "Get a copy of your data by email",
};

export default function SettingsPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const switcherOn = useFeature("account_switcher");
  const teamProductionOn = useFeature("team_production");
  const vacationOn = useFeature("vacation_mode");
  const dataExportOn = useFeature("data_export");

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg space-y-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </AppShell>
    );
  }

  const tiles = [
    ...(switcherOn && !user.isDesigner ? [BECOME_DESIGNER_TILE] : []),
    ...(switcherOn && user.isDesigner && user.isClient === false
      ? [SET_UP_CLIENT_TILE]
      : []),
    ...(teamProductionOn && user.isDesigner ? [STAGE_TEMPLATES_TILE] : []),
    ...(vacationOn && user.isDesigner ? [VACATION_TILE] : []),
    ...TILES.filter((t) => !t.designerOnly || user.isDesigner),
    ...(dataExportOn ? [DATA_EXPORT_TILE] : []),
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-7">
        <div>
          <Link
            href="/profile"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background text-p1 inline-flex items-center gap-1.5 rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to profile
          </Link>
          <header className="mt-4">
            <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
              Account
            </p>
            <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
              Settings
            </h1>
            <p className="text-muted-foreground text-p3 mt-2">
              Manage your preferences, privacy, and account access.
            </p>
          </header>
        </div>

        {/* Image quality - inline because it's a single toggle, not
            worth a dedicated sub-route */}
        <ImageQualitySection />

        {/* Available tiles */}
        <GlassCard variant="solid" className="space-y-1 p-2">
          {tiles.map((tile) => (
            <MenuItem
              key={`${tile.href}-${tile.label}`}
              href={tile.href}
              icon={tile.icon}
              label={tile.label}
              description={tile.description}
              chevron
            />
          ))}
        </GlassCard>

        {/* Danger zone */}
        <section>
          <p className="text-status-error text-p2 mb-3 font-semibold tracking-[0.18em] uppercase">
            Danger zone
          </p>
          <GlassCard variant="solid" className="border-status-error/20 p-2">
            <MenuItem
              href="/settings/delete-account"
              icon={Trash2}
              label="Delete account"
              description="Deactivate now with a 30-day restore window"
              chevron
              className="text-status-error-fg hover:bg-status-error-soft hover:text-status-error-fg focus-visible:border-status-error focus-visible:ring-status-error"
            />
          </GlassCard>
        </section>
      </div>
    </AppShell>
  );
}

const IMAGE_QUALITY_OPTIONS: ReadonlyArray<{
  value: ImageQuality;
  label: string;
  description: string;
}> = [
  {
    value: "saver",
    label: "Data saver",
    description: "Smaller images, lighter on your data",
  },
  {
    value: "standard",
    label: "Standard",
    description: "Default size and clarity",
  },
  {
    value: "high",
    label: "High quality",
    description: "Sharper images on fast connections",
  },
];

function ImageQualitySection() {
  const quality = usePreferencesStore((s) => s.imageQuality);
  const setQuality = usePreferencesStore((s) => s.setImageQuality);

  return (
    <section aria-labelledby="image-quality-heading">
      <p
        id="image-quality-heading"
        className="text-muted-foreground text-p2 mb-3 font-semibold tracking-[0.18em] uppercase"
      >
        Image quality
      </p>
      <GlassCard
        variant="solid"
        className="space-y-1 p-2"
        role="radiogroup"
        aria-label="Image quality"
      >
        {IMAGE_QUALITY_OPTIONS.map((option) => {
          const active = option.value === quality;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active ? "true" : "false"}
              data-active={active || undefined}
              onClick={() => setQuality(option.value)}
              className={cn(
                "group bg-card text-p1 text-foreground/80 hover:text-foreground focus-visible:border-primary focus-visible:ring-ring focus-visible:ring-offset-background flex min-h-11 w-full items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left transition-[box-shadow,border-color,background-color,color] duration-200 outline-none hover:shadow-[var(--shadow-1)] focus-visible:ring-2 focus-visible:ring-offset-2 active:shadow-[var(--shadow-2)]",
                active &&
                  "border-primary bg-primary text-primary-foreground hover:text-primary-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full ring-1 transition-colors",
                  active
                    ? "bg-primary-foreground ring-primary-foreground"
                    : "ring-border bg-transparent"
                )}
                aria-hidden
              >
                {active && (
                  <span className="bg-primary size-1.5 rounded-full" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-display block font-semibold tracking-tight">
                  {option.label}
                </span>
                <span
                  className={cn(
                    "text-p2 block truncate",
                    active
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground"
                  )}
                >
                  {option.description}
                </span>
              </span>
            </button>
          );
        })}
      </GlassCard>
    </section>
  );
}
