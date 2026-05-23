"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "./star-rating";
import { ReviewPhotoUpload } from "./review-photo-upload";
import { useSubmitReview } from "@/lib/hooks/use-reviews";
import { toast } from "sonner";

const MAX_COMMENT = 1000;

interface ReviewFormProps {
  orderId: string;
  /**
   * Designer's profile slug. When passed, the post-submit refetch also
   * invalidates the designer's public profile cache so the new rating
   * + review show up there without a hard reload.
   */
  designerSlug?: string;
  onSuccess: () => void;
  onSkip?: () => void;
}

export function ReviewForm({
  orderId,
  designerSlug,
  onSuccess,
  onSkip,
}: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const { submitReview, loading } = useSubmitReview();

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Please select a star rating.");
      return;
    }

    try {
      await submitReview(
        orderId,
        rating,
        comment.trim() || undefined,
        photos.length > 0 ? photos : undefined,
        designerSlug
      );
      toast.success("Review submitted! Thank you for your feedback.");
      onSuccess();
    } catch {
      toast.error("Failed to submit review. Please try again.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Star Rating */}
      <div className="space-y-2 text-center">
        <p className="text-sm font-medium">How was your experience?</p>
        <StarRating value={rating} onChange={setRating} size="lg" showLabel />
      </div>

      {/* Comment */}
      <div className="space-y-1.5">
        <Textarea
          placeholder="Share your experience (optional)..."
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
          rows={3}
        />
        <p className="text-muted-foreground text-right text-xs">
          {comment.length}/{MAX_COMMENT}
        </p>
      </div>

      {/* Photo Upload */}
      <ReviewPhotoUpload files={photos} onChange={setPhotos} />

      {/* Actions */}
      <div className="flex gap-2">
        <Button
          onClick={handleSubmit}
          disabled={rating === 0}
          loading={loading}
          loadingLabel="Submitting..."
          className="flex-1"
        >
          Submit Review
        </Button>
        {onSkip && (
          <Button variant="ghost" onClick={onSkip} disabled={loading}>
            Skip
          </Button>
        )}
      </div>
    </div>
  );
}
