"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import { BECOME_DESIGNER } from "@/lib/graphql/mutations/auth";
import type { BecomeDesignerData } from "@/types/graphql";
import { useAuthStore } from "@/lib/stores/auth";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { refreshAuthUser } from "@/lib/auth/auth-user";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

const BECOME_DESIGNER_FAILED =
  "Couldn't set up your designer profile. Try again.";

/**
 * Adds the designer profile to the signed-in user, then opens the given
 * screen. Designer signup is open: admins review designers afterwards.
 */
export function useBecomeDesigner() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [mutate, { loading }] = useMutation(BECOME_DESIGNER);
  const [error, setError] = useState<string | null>(null);

  const becomeDesigner = async (destination: string) => {
    setError(null);
    try {
      const { data } = await mutate();
      if ((data as BecomeDesignerData | undefined)?.becomeDesigner) {
        setUser({ ...user!, isDesigner: true });
        // Pull the new designer profile (slug) into the store now.
        void refreshAuthUser().catch(() => undefined);
        toast.success("Welcome to Nidlo!");
        router.push(destination);
      }
    } catch (caught) {
      setError(serverErrorMessage(caught, BECOME_DESIGNER_FAILED));
    }
  };

  return { becomeDesigner, loading, error };
}

export function BecomeDesignerCard({
  onBack,
  destination = "/onboarding",
}: {
  onBack: () => void;
  destination?: string;
}) {
  const { becomeDesigner, loading, error } = useBecomeDesigner();

  return (
    <GlassCard variant="solid" className="p-6 sm:p-8">
      <header className="mb-7">
        <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
          Become a designer
        </h1>
        <p className="text-muted-foreground text-p1 mt-1.5">
          Take orders with the same login. Your client orders stay as they are.
        </p>
      </header>
      {error && (
        <p role="alert" className="text-destructive text-p2 mb-4">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onBack}
          disabled={loading}
        >
          Back
        </Button>
        <Button
          type="button"
          size="lg"
          className="flex-1"
          onClick={() => void becomeDesigner(destination)}
          loading={loading}
          loadingLabel="Setting up..."
        >
          Continue as designer
        </Button>
      </div>
    </GlassCard>
  );
}
