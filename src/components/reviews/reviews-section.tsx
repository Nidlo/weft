"use client";

import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Loader2 } from "lucide-react";
import {
  useDesignerReviews,
  useRatingBreakdown,
} from "@/lib/hooks/use-reviews";
import { RatingBreakdown } from "./rating-breakdown";
import { ReviewCard } from "./review-card";

interface ReviewsSectionProps {
  designerId: string;
  averageRating: number;
  totalReviews: number;
  isDesigner?: boolean;
}

export function ReviewsSection({
  designerId,
  averageRating,
  totalReviews,
  isDesigner,
}: ReviewsSectionProps) {
  const { breakdown, loading: breakdownLoading } =
    useRatingBreakdown(designerId);
  const { reviews, loading, hasMorePages, loadMore } = useDesignerReviews(
    designerId,
    5
  );

  if (totalReviews === 0) {
    return (
      <div id="reviews">
        <h2 className="text-display text-h3 mb-3 font-semibold">Reviews</h2>
        <p className="text-muted-foreground text-p1">No reviews yet.</p>
      </div>
    );
  }

  return (
    <div id="reviews">
      <h2 className="text-display text-h3 mb-4 font-semibold">Reviews</h2>

      {/* Rating Breakdown */}
      {breakdown && !breakdownLoading && (
        <GlassCard variant="solid" className="mb-4 p-5">
          <RatingBreakdown
            breakdown={breakdown}
            averageRating={averageRating}
            totalReviews={totalReviews}
          />
        </GlassCard>
      )}

      {/* Review List */}
      <div className="divide-y">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} isDesigner={isDesigner} />
        ))}
      </div>

      {/* Loading state */}
      {loading && reviews.length === 0 && (
        <div className="flex justify-center py-8">
          <Loader2
            className="text-muted-foreground size-5 animate-spin"
            aria-hidden
          />
        </div>
      )}

      {/* Load More */}
      {hasMorePages && (
        <div className="mt-4 text-center">
          <Button
            variant="outline"
            shape="rounded"
            onClick={loadMore}
            loading={loading}
            loadingLabel="Loading..."
          >
            Load More Reviews
          </Button>
        </div>
      )}
    </div>
  );
}
