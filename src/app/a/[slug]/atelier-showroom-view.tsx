"use client";

import Image from "next/image";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { ThreadDivider } from "@/components/ui/thread-divider";
import { ReviewCard } from "@/components/reviews/review-card";
import { SaveButton } from "@/components/shared/save-button";
import { ShareButtons } from "@/components/shared/share-buttons";
import { APP_URL } from "@/lib/config";
import { backOnLabel } from "@/lib/utils/vacation";
import type { GqlAtelierShowroom } from "@/types/graphql";

interface Props {
  atelier: GqlAtelierShowroom;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/** The public atelier page: who they are, their work, reviews, and a way to order. */
export function AtelierShowroomView({ atelier }: Props) {
  const owner = atelier.members.find((member) => member.isOwner);
  const orderHref = owner
    ? `/blueprint?designer=${encodeURIComponent(owner.designerSlug)}&atelier=${encodeURIComponent(atelier.id)}`
    : null;

  return (
    <AppShell bare>
      <section className="bg-thread-mesh">
        <div className="mx-auto max-w-5xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16">
          <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
            Nidlo · Atelier
          </p>
          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end">
            {atelier.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- ImageKit URL, already sized by the CDN
              <img
                src={atelier.logoUrl}
                alt={`${atelier.name} logo`}
                className="size-24 rounded-2xl object-cover"
              />
            ) : (
              <div className="bg-secondary size-24 rounded-2xl" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-display text-h1 leading-tight font-semibold tracking-tight">
                {atelier.name}
              </h1>
              <div className="text-muted-foreground text-p1 mt-2 flex flex-wrap items-center gap-4">
                {atelier.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-4" aria-hidden />
                    {atelier.city}
                  </span>
                )}
                {atelier.totalReviews > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-4" aria-hidden />
                    {atelier.ratingAvg.toFixed(1)} ({atelier.totalReviews}{" "}
                    {atelier.totalReviews === 1 ? "review" : "reviews"})
                  </span>
                )}
              </div>
            </div>
          </div>
          {atelier.description && (
            <p className="text-p1 mt-6 max-w-2xl">{atelier.description}</p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {atelier.isAcceptingOrders && orderHref ? (
              <Button asChild>
                <Link href={orderHref}>Start an order</Link>
              </Button>
            ) : (
              <p className="text-muted-foreground text-p1">
                {atelier.backOn
                  ? `Away right now. ${backOnLabel(atelier.backOn)}.`
                  : "Not taking new orders right now."}
              </p>
            )}
            <SaveButton
              kind="atelier"
              id={atelier.id}
              name={atelier.name}
              variant="outline"
            />
            <ShareButtons
              url={`${APP_URL}/a/${atelier.slug}`}
              title={atelier.name}
              description={atelier.description ?? undefined}
              message={`See ${atelier.name} on Nidlo and start an order:`}
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
        {atelier.members.length > 0 && (
          <section>
            <ThreadDivider tone="copper" label="The team" />
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {atelier.members.map((member) => (
                <li key={member.designerSlug}>
                  <Link
                    href={`/designer/${member.designerSlug}`}
                    className="flex flex-col items-center gap-2 text-center"
                  >
                    <Avatar className="size-16">
                      <AvatarImage
                        src={member.avatarUrl ?? undefined}
                        alt={member.displayName}
                      />
                      <AvatarFallback>
                        {initials(member.displayName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-p1 font-medium">
                      {member.displayName}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {atelier.portfolio.length > 0 && (
          <section>
            <ThreadDivider tone="copper" label="Their work" />
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {atelier.portfolio.map((image) => (
                <li
                  key={image.url}
                  className="relative aspect-square overflow-hidden rounded-xl"
                >
                  <Image
                    src={image.thumbnailUrl ?? image.url}
                    alt={image.caption ?? `Work by ${atelier.name}`}
                    fill
                    sizes="(min-width: 640px) 33vw, 50vw"
                    className="object-cover"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <ThreadDivider tone="copper" label="Reviews" />
          {atelier.reviews.length > 0 ? (
            <GlassCard
              variant="solid"
              className="divide-border mt-6 divide-y px-5"
            >
              {atelier.reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </GlassCard>
          ) : (
            <p className="text-muted-foreground text-p1 mt-6">
              No reviews yet.
            </p>
          )}
        </section>
      </div>
    </AppShell>
  );
}
