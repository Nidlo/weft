"use client";

import Link from "next/link";
import { Star, MapPin } from "lucide-react";

import { SaveButton } from "@/components/shared/save-button";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatPesewasShort } from "@/lib/utils/order";
import { useImageThumbnail } from "@/lib/utils/imagekit";
import { backOnLabel } from "@/lib/utils/vacation";
import { cn } from "@/lib/utils";
import type { DesignerCard as DesignerCardType } from "@/types/graphql";

interface Props {
  designer: DesignerCardType;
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

export function DesignerCard({ designer }: Props) {
  const specs = Array.isArray(designer.specializations)
    ? designer.specializations
    : typeof designer.specializations === "string"
      ? JSON.parse(designer.specializations as string)
      : [];

  const name = designer.displayName ?? designer.fullName ?? "Designer";
  const designerAvatar = useImageThumbnail(designer.avatarUrl, 112);

  return (
    <div className="relative">
      <Link
        href={`/designer/${designer.slug}`}
        className="group focus-visible:ring-ring focus-visible:ring-offset-background block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        <GlassCard variant="solid" interactive glow="copper" className="p-5">
          <div className="flex items-start gap-4">
            <Avatar className="ring-border h-14 w-14 ring-1">
              <AvatarImage src={designerAvatar} alt={name} />
              <AvatarFallback className="bg-secondary text-p1 font-medium">
                {getInitials(designer.displayName ?? designer.fullName)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 pr-9">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-display text-h3 truncate">{name}</h3>
                {!designer.isAcceptingOrders && (
                  <Badge
                    variant="neutral"
                    className="text-p4 shrink-0 tracking-wider uppercase"
                  >
                    {designer.backOn
                      ? backOnLabel(designer.backOn)
                      : "Unavailable"}
                  </Badge>
                )}
              </div>
              {designer.city && (
                <p className="text-p1 text-muted-foreground mt-0.5 flex items-center gap-1">
                  <MapPin className="size-3" aria-hidden />
                  <span className="truncate">
                    {designer.city}
                    {designer.distance != null && (
                      <span className="text-muted-foreground/70">
                        {" · "}
                        {designer.distance.toFixed(1)} km
                      </span>
                    )}
                  </span>
                </p>
              )}
            </div>
          </div>

          {specs.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {specs.slice(0, 3).map((s: string) => (
                <Badge
                  key={s}
                  variant="neutral"
                  bordered
                  className="text-p2 capitalize"
                >
                  {s.replace(/-/g, " ")}
                </Badge>
              ))}
              {specs.length > 3 && (
                <Badge variant="neutral" bordered className="text-p2">
                  +{specs.length - 3}
                </Badge>
              )}
            </div>
          )}

          <div className="border-border/60 text-p1 mt-4 flex items-center justify-between border-t pt-3">
            <div className="flex items-center gap-1.5">
              <Star
                className={cn(
                  "fill-copper text-copper size-4 transition-transform duration-300",
                  "group-hover:scale-110 group-hover:rotate-12"
                )}
                aria-hidden
              />
              <span className="font-semibold tabular-nums">
                {designer.ratingAvg.toFixed(1)}
              </span>
              <span className="text-muted-foreground">
                ({designer.totalReviews})
              </span>
            </div>
            {designer.pricingMin != null && designer.pricingMax != null && (
              <span className="text-foreground/80 font-medium tabular-nums">
                {formatPesewasShort(designer.pricingMin)} -{" "}
                {formatPesewasShort(designer.pricingMax)}
              </span>
            )}
          </div>
        </GlassCard>
      </Link>
      <SaveButton
        kind="designer"
        id={designer.id}
        name={name}
        className="absolute top-2 right-2"
      />
    </div>
  );
}
