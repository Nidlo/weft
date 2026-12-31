"use client";

import { useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";

import { Button, type ButtonProps } from "@/components/ui/button";
import {
  useSavedProfile,
  type SavedProfileKind,
} from "@/lib/hooks/use-saved-profiles";
import { useAuthStore } from "@/lib/stores/auth";
import { cn } from "@/lib/utils";

interface Props {
  kind: SavedProfileKind;
  /** The designer's user id, or the atelier's id. */
  id: string;
  name: string;
  variant?: ButtonProps["variant"];
  className?: string;
}

/**
 * The heart that saves a designer or an atelier. Signed-out visitors are
 * sent to sign in and brought back; nobody sees one on their own profile.
 */
export function SaveButton({
  kind,
  id,
  name,
  variant = "ghost",
  className,
}: Props) {
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authPending = useAuthStore((s) => !s._hasHydrated || s.isLoading);
  const { isSaved, loading, saving, setSaved } = useSavedProfile(kind, id);

  if (userId === id) return null;

  const handleClick = () => {
    if (saving) return;
    if (!isAuthenticated) {
      const { pathname, search } = window.location;
      router.push(`/auth?next=${encodeURIComponent(pathname + search)}`);
      return;
    }
    void setSaved(!isSaved);
  };

  return (
    <Button
      type="button"
      variant={variant}
      shape="rounded"
      size="icon"
      className={cn("relative size-11", className)}
      disabled={authPending || loading}
      aria-disabled={saving || undefined}
      aria-busy={saving || undefined}
      aria-pressed={isSaved}
      aria-label={isSaved ? `Remove ${name} from saved` : `Save ${name}`}
      onClick={handleClick}
    >
      <Heart
        className={cn("size-5", isSaved && "fill-copper text-copper")}
        aria-hidden
      />
      {saving && (
        <Loader2
          className="text-copper absolute inset-1 size-9 animate-spin"
          strokeWidth={1}
          aria-hidden
        />
      )}
    </Button>
  );
}
