"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { ATELIER_ROLES } from "@/lib/graphql/queries/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { permissionLabel } from "@/lib/atelier-permissions";
import type { GqlAtelierRole } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AtelierRolesPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const { data, error } = useQuery<{ atelierRoles: GqlAtelierRole[] }>(
    ATELIER_ROLES,
    { variables: { atelierId: id }, skip: !isReady || !enabled }
  );

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-6">
        <div>
          <Link
            href={`/ateliers/${id}`}
            className="text-muted-foreground hover:text-foreground text-p1 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to atelier
          </Link>
          <h1 className="text-display text-h1 mt-4 leading-tight font-semibold tracking-tight">
            Roles
          </h1>
          <p className="text-muted-foreground text-p3 mt-2">
            What each person in the atelier can see and do.
          </p>
        </div>

        {error ? (
          <GlassCard variant="solid" className="p-6" role="alert">
            {serverErrorMessage(error, "Couldn't load the roles.")}
          </GlassCard>
        ) : !data ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <ul className="space-y-3">
            {data.atelierRoles.map((role) => (
              <li key={role.id}>
                <GlassCard variant="solid" className="p-5">
                  <h2 className="text-display text-h4 font-semibold tracking-tight">
                    {role.name}
                  </h2>
                  <ul className="text-p1 text-muted-foreground mt-2 list-disc space-y-1 pl-5">
                    {role.permissions.map((key) => (
                      <li key={key}>{permissionLabel(key)}</li>
                    ))}
                  </ul>
                </GlassCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
