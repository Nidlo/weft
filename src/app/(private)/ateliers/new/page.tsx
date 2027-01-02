"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { CREATE_ATELIER } from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { switchContextAndReload } from "@/lib/context-switch";
import type { AtelierInput, GqlAtelier } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { AtelierForm } from "@/components/atelier/atelier-form";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

const NEEDS_DESIGNER = "Set up a designer profile to create an atelier";
const CREATE_FAILED = "Couldn't create the atelier. Try again.";

export default function NewAtelierPage() {
  const router = useRouter();
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const [createAtelier, { loading }] = useMutation<{
    createAtelier: GqlAtelier;
  }>(CREATE_ATELIER);

  useEffect(() => {
    if (isReady && user && !enabled) router.replace("/dashboard");
  }, [isReady, user, enabled, router]);

  const handleSubmit = async (input: AtelierInput) => {
    try {
      const { data } = await createAtelier({
        variables: { input: { ...input, countryCode: user?.countryCode } },
      });
      const atelier = data?.createAtelier;
      if (!atelier) return;
      toast.success(`${atelier.name} is ready`);
      await switchContextAndReload(
        "organization",
        atelier.id,
        `/ateliers/${atelier.id}`
      );
    } catch (error) {
      toast.error(serverErrorMessage(error, CREATE_FAILED));
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-lg">
        {!isReady || !user || !enabled ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <GlassCard variant="solid" className="p-6 sm:p-8">
            <header className="mb-7">
              <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
                Create an atelier
              </h1>
              <p className="text-muted-foreground text-p1 mt-1.5">
                Run your team in one place. You can add a logo and invite people
                next.
              </p>
            </header>
            {user.isDesigner ? (
              <AtelierForm
                submitLabel="Create atelier"
                saving={loading}
                onSubmit={(input) => void handleSubmit(input)}
              />
            ) : (
              <div className="space-y-4">
                <p className="text-p1" role="status">
                  {NEEDS_DESIGNER}.
                </p>
                <Button asChild size="lg" className="w-full">
                  <Link href="/settings/become-designer">
                    Become a designer
                  </Link>
                </Button>
              </div>
            )}
          </GlassCard>
        )}
      </div>
    </AppShell>
  );
}
