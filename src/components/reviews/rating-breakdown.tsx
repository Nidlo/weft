"use client";

import { Star } from "lucide-react";
import type { GqlRatingBreakdown } from "@/types/graphql";

interface RatingBreakdownProps {
  breakdown: GqlRatingBreakdown;
  averageRating: number;
  totalReviews: number;
}

export function RatingBreakdown({
  breakdown,
  averageRating,
  totalReviews,
}: RatingBreakdownProps) {
  const bars = [
    { stars: 5, count: breakdown.five },
    { stars: 4, count: breakdown.four },
    { stars: 3, count: breakdown.three },
    { stars: 2, count: breakdown.two },
    { stars: 1, count: breakdown.one },
  ];

  const max = Math.max(...bars.map((b) => b.count), 1);

  return (
    <div className="flex gap-6">
      {/* Average */}
      <div className="flex flex-col items-center justify-center">
        <p className="text-display text-h0 tabular-nums">
          {averageRating.toFixed(1)}
        </p>
        <div className="mt-1 flex gap-0.5">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              aria-hidden
              className={`size-3.5 ${
                s <= Math.round(averageRating)
                  ? "fill-copper text-copper"
                  : "text-muted-foreground/30 fill-none"
              }`}
            />
          ))}
        </div>
        <p className="text-muted-foreground text-p2 mt-1">
          {totalReviews} reviews
        </p>
      </div>

      {/* Bars */}
      <div className="flex flex-1 flex-col gap-1.5">
        {bars.map(({ stars, count }) => (
          <div key={stars} className="flex items-center gap-2">
            <span className="text-muted-foreground text-p2 w-4 text-right">
              {stars}
            </span>
            <Star className="fill-copper text-copper size-3" aria-hidden />
            <div className="bg-muted relative h-2 flex-1 overflow-hidden rounded-full">
              <div
                className="bg-copper absolute inset-y-0 left-0 rounded-full transition-all"
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
            <span className="text-muted-foreground text-p2 w-6 text-right tabular-nums">
              {count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
