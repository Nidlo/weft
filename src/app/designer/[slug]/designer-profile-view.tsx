"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Hammer,
  MapPin,
  MessageSquare,
  Package,
  Star,
} from "lucide-react";

import { TRACK_PROFILE_VIEW } from "@/lib/graphql/mutations/profile";
import { useAuthStore } from "@/lib/stores/auth";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { ThreadDivider } from "@/components/ui/thread-divider";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { ReviewsSection } from "@/components/reviews/reviews-section";
import { SocialLinksSection } from "@/components/designer-profile/social-links-section";
import { SaveButton } from "@/components/shared/save-button";
import { ShareButtons } from "@/components/shared/share-buttons";
import { parseStringList } from "@/lib/utils/parse-list";
import { formatPesewasShort } from "@/lib/utils/order";
import { useImageThumbnail } from "@/lib/utils/imagekit";
import { backOnLabel } from "@/lib/utils/vacation";
import { cn } from "@/lib/utils";
import type { GqlUserWithProfile, PortfolioImage } from "@/types/graphql";

interface Props {
  designer: GqlUserWithProfile;
  /** `public_id` of a portfolio piece to open on load, from a shared link. */
  initialItem?: string | null;
}

function getInitials(name: string | null): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// "Avg response" tile formatter. Backend reports in minutes; we render
// the most useful unit so a 25-minute average reads as "25m" instead of
// "0h" (the old `/60 -> h` rounded sub-hour replies to nothing) and a
// 6-hour average as "6h". Null = no measurable replies yet -> "-".
function formatResponseTime(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return "-";
  if (minutes < 60) return `${minutes}m`;
  return `${Math.round(minutes / 60)}h`;
}

function parseImages(raw: unknown): PortfolioImage[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as PortfolioImage[];
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  return [];
}

function portfolioItemUrl(
  slug: string | undefined,
  image: PortfolioImage | undefined
): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const base = `${origin}/designer/${slug ?? ""}`;
  return image?.public_id
    ? `${base}?item=${encodeURIComponent(image.public_id)}`
    : base;
}

export function DesignerProfileView({ designer, initialItem = null }: Props) {
  const router = useRouter();
  const profile = designer.designerProfile;
  const images = parseImages(profile?.portfolioImages);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(() => {
    const index = initialItem
      ? images.findIndex((img) => img.public_id === initialItem)
      : -1;
    return index >= 0 ? index : null;
  });
  const specs = parseStringList(profile?.specializations);
  const displayName = profile?.displayName ?? designer.fullName ?? "Designer";
  const designerAvatar = useImageThumbnail(designer.avatarUrl, 224);

  // The designer's public-visibility choices. Backend already scrubs the
  // hidden field data for non-owners; this map lets the page also skip
  // rendering whole sections (so a hidden "stats" doesn't show an empty
  // 0 / 0% / - block). Missing map (older API) -> treat as all-visible.
  const vis = profile?.publicVisibility;
  const showStats = vis?.stats !== false;
  const canOrder = !!profile?.isAcceptingOrders && !profile.backOn;
  const closedLabel = profile?.backOn
    ? backOnLabel(profile.backOn)
    : "Not accepting orders";
  const hasWorkshop = !!(profile?.workshopName || profile?.workshopAddress);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const mobileNavShown = hasHydrated && isAuthenticated;

  // Fire-and-forget profile view tracking. Silent-swallow is intentional:
  // a failed view-count increment is cosmetic and must not surface to the
  // viewer (the page renders fine without it).
  const [trackView] = useMutation(TRACK_PROFILE_VIEW);
  const tracked = useRef(false);
  useEffect(() => {
    if (profile?.slug && !tracked.current) {
      tracked.current = true;
      trackView({ variables: { slug: profile.slug } }).catch(() => {});
    }
  }, [profile?.slug, trackView]);

  return (
    <AppShell bare>
      {/* Editorial hero band - bg-thread-mesh ties it visually to the home + auth */}
      <section className="bg-thread-mesh relative overflow-hidden">
        <div
          className="via-copper/40 pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent"
          aria-hidden
        />
        <div className="mx-auto max-w-5xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 sm:pb-12">
          <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
            Nidlo · Designer
          </p>

          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
            <Avatar className="ring-background size-24 shrink-0 ring-2 sm:size-28">
              <AvatarImage
                src={designerAvatar}
                alt={displayName}
                // Above-the-fold LCP candidate - hint the browser to
                // fetch it ahead of below-fold portfolio images.
                fetchPriority="high"
              />
              <AvatarFallback className="bg-secondary text-2xl font-semibold">
                {getInitials(profile?.displayName ?? designer.fullName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-display text-h1 leading-[1.1] font-semibold tracking-tight text-balance sm:text-[2.5rem]">
                  {displayName}
                </h1>
                {designer.isVerified && (
                  <Badge variant="success" bordered>
                    <CheckCircle2 aria-hidden />
                    Verified
                  </Badge>
                )}
                {profile && !canOrder && (
                  <Badge variant="neutral">{closedLabel}</Badge>
                )}
              </div>

              {designer.city && (
                <p className="text-muted-foreground text-p1 mt-2 flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden />
                  <span>{designer.city}</span>
                </p>
              )}

              <div className="text-p1 mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <span className="flex items-center gap-1.5">
                  <Star
                    className="fill-copper text-copper h-4 w-4"
                    aria-hidden
                  />
                  <span className="text-display text-p3 font-semibold tabular-nums">
                    {(profile?.ratingAvg ?? 0).toFixed(1)}
                  </span>
                  <span className="text-muted-foreground">
                    ({profile?.totalReviews ?? 0} reviews)
                  </span>
                </span>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Package className="h-4 w-4" aria-hidden />
                  <span className="text-foreground font-medium tabular-nums">
                    {profile?.ordersCompleted ?? 0}
                  </span>{" "}
                  orders completed
                </span>
              </div>
            </div>
          </div>

          {/* Action panel - glass surface, sits below the hero */}
          {/* No backdrop filter below sm: it would trap the fixed CTA inside the card. */}
          <GlassCard
            variant="solid"
            className="mt-8 flex flex-col gap-3 p-4 max-sm:backdrop-filter-none sm:flex-row sm:items-center sm:gap-4"
          >
            <Button
              size="lg"
              shape="rounded"
              className={cn(
                "fixed inset-x-3 z-40 gap-1.5 shadow-[var(--shadow-3)]",
                mobileNavShown
                  ? "bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)]"
                  : "bottom-[calc(env(safe-area-inset-bottom)+0.75rem)]",
                "sm:static sm:inset-x-auto sm:z-auto sm:flex-1 sm:shadow-none"
              )}
              disabled={!canOrder}
              onClick={() =>
                router.push(`/blueprint?designer=${profile?.slug ?? ""}`)
              }
            >
              {canOrder ? "Request a quote" : closedLabel}
              {canOrder && <ArrowRight className="h-4 w-4" aria-hidden />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              shape="rounded"
              className="gap-1.5 sm:w-44"
            >
              <MessageSquare className="size-4" aria-hidden />
              Message
            </Button>
            <div className="flex items-center gap-2">
              <SaveButton
                kind="designer"
                id={designer.id}
                name={displayName}
                variant="outline"
              />
              <ShareButtons
                url={`${typeof window !== "undefined" ? window.location.origin : ""}/designer/${profile?.slug ?? ""}`}
                title={displayName}
                specializations={specs}
              />
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Body - editorial-spaced sections */}
      <div className="mx-auto max-w-5xl space-y-12 px-4 pt-12 pb-28 sm:px-6 sm:pb-16">
        {profile?.bio && (
          <SectionBlock eyebrow="About" title={`Meet ${displayName}.`}>
            <p className="text-foreground/85 text-p3 leading-relaxed text-pretty whitespace-pre-line">
              {profile.bio}
            </p>
          </SectionBlock>
        )}

        {specs.length > 0 && (
          <SectionBlock eyebrow="Craft" title="What they specialize in">
            <div className="flex flex-wrap gap-2">
              {specs.map((s) => (
                <span
                  key={s}
                  className="border-border bg-card text-p1 inline-flex min-h-9 items-center gap-2 rounded-full border px-4 font-medium capitalize"
                >
                  <span className="bg-copper size-1 rounded-full" aria-hidden />
                  {s.replace(/-/g, " ")}
                </span>
              ))}
            </div>
          </SectionBlock>
        )}

        {profile?.pricingMin != null && profile?.pricingMax != null && (
          <SectionBlock eyebrow="Pricing" title="Typical price range">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="text-display text-h1 font-semibold tabular-nums">
                {formatPesewasShort(profile.pricingMin)}
                <span className="text-muted-foreground/50 mx-3">-</span>
                {formatPesewasShort(profile.pricingMax)}
              </span>
              <p className="text-muted-foreground text-p1">
                Final price varies by design complexity and materials.
              </p>
            </div>
          </SectionBlock>
        )}

        {hasWorkshop && (
          <SectionBlock eyebrow="Studio" title="Where they work">
            <div className="border-border bg-card flex flex-col gap-2 rounded-xl border p-5 shadow-[var(--shadow-2)]">
              {profile?.workshopName && (
                <p className="text-display text-h4 font-semibold tracking-tight">
                  {profile.workshopName}
                </p>
              )}
              {profile?.workshopAddress && (
                <p className="text-muted-foreground text-p1 flex items-start gap-2">
                  <MapPin
                    className="text-copper mt-0.5 size-4 shrink-0"
                    aria-hidden
                  />
                  <span>{profile.workshopAddress}</span>
                </p>
              )}
            </div>
          </SectionBlock>
        )}

        {showStats && (
          <SectionBlock eyebrow="Performance" title="Track record">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <PerformanceStat
                icon={Package}
                value={`${profile?.ordersCompleted ?? 0}`}
                label="Completed"
              />
              <PerformanceStat
                icon={Hammer}
                value={`${profile?.activeOrders ?? 0}`}
                label="In progress"
              />
              <PerformanceStat
                icon={CheckCircle2}
                value={`${Math.round((profile?.onTimeRate ?? 0) * 100)}%`}
                label="On time"
              />
              <PerformanceStat
                icon={Clock}
                value={formatResponseTime(profile?.responseTimeAvg ?? null)}
                label="Avg response"
              />
            </div>
          </SectionBlock>
        )}

        {images.length > 0 && (
          <SectionBlock eyebrow="Portfolio" title="Recent work">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setLightboxIndex(i)}
                  aria-label={img.caption || `View portfolio image ${i + 1}`}
                  className={cn(
                    "group bg-muted ring-border relative aspect-square overflow-hidden rounded-xl ring-1",
                    "hover:ring-copper/40 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-(--shadow-glow)",
                    "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  )}
                >
                  <Image
                    src={img.thumbnail_url || img.url}
                    alt={img.caption || `Portfolio image ${i + 1}`}
                    fill
                    sizes="(max-width: 640px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {img.caption && (
                    <div className="from-ink/70 via-ink/40 absolute inset-x-0 bottom-0 bg-linear-to-t to-transparent p-3">
                      <p className="text-bone text-p2 truncate font-medium">
                        {img.caption}
                      </p>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </SectionBlock>
        )}

        {profile?.socialLinks && (
          <SectionBlock eyebrow="Off platform" title="Find them online">
            <SocialLinksSection links={profile.socialLinks} />
          </SectionBlock>
        )}

        <ThreadDivider tone="copper" label="Reviews" />

        <ReviewsSection
          designerId={designer.id}
          averageRating={profile?.ratingAvg ?? 0}
          totalReviews={profile?.totalReviews ?? 0}
        />
      </div>

      <ImageLightbox
        images={images.map((img) => ({
          url: img.url,
          caption: img.caption,
        }))}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
        actions={(i) => {
          const url = portfolioItemUrl(profile?.slug ?? undefined, images[i]);
          return (
            <ShareButtons
              url={url}
              title={displayName}
              message={`Look at this piece by ${displayName} on Nidlo: ${url}`}
            />
          );
        }}
      />
    </AppShell>
  );
}

interface SectionBlockProps {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}

function SectionBlock({ eyebrow, title, children }: SectionBlockProps) {
  return (
    <section>
      <header className="mb-5">
        <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
          {eyebrow}
        </p>
        <h2 className="text-display text-h2 mt-1.5 font-semibold tracking-tight">
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}

interface PerformanceStatProps {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  value: string;
  label: string;
}

function PerformanceStat({ icon: Icon, value, label }: PerformanceStatProps) {
  return (
    <GlassCard variant="solid" className="p-5 text-center sm:p-6">
      <Icon className="text-copper mx-auto h-5 w-5" aria-hidden />
      <p className="text-display text-h1 mt-3 font-semibold tabular-nums">
        {value}
      </p>
      <p className="text-muted-foreground text-p2 mt-1 font-semibold tracking-[0.16em] uppercase">
        {label}
      </p>
    </GlassCard>
  );
}
