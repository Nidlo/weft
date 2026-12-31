"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  ChartNoAxesColumn,
  History,
  ListOrdered,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { activeAtelierId } from "@/lib/context";
import { switchContextAndReload } from "@/lib/context-switch";
import { apolloClient } from "@/lib/graphql/client";
import { ATELIER } from "@/lib/graphql/queries/atelier";
import {
  CLOSE_ATELIER,
  UPDATE_ATELIER,
  UPDATE_ATELIER_LOGO,
} from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import type { AtelierInput, GqlAtelier } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { AtelierForm } from "@/components/atelier/atelier-form";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { MenuItem } from "@/components/ui/menu-item";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SAVE_FAILED = "Couldn't save the atelier. Try again.";

const PayoutAccountManager = dynamic(
  () =>
    import("@/components/earnings/payout-account-manager").then(
      (m) => m.PayoutAccountManager
    ),
  { loading: () => <Skeleton className="h-40 w-full rounded-2xl" /> }
);

export default function AtelierSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const rolesOn = useFeature("atelier_roles");
  const teamProductionOn = useFeature("team_production");
  const financeOn = useFeature("atelier_finance");
  const { data, loading, error } = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id },
    skip: !isReady || !enabled,
  });
  const [updateAtelier, { loading: saving }] = useMutation(UPDATE_ATELIER);
  const [updateLogo, { loading: uploading }] = useMutation(UPDATE_ATELIER_LOGO);
  const [closeAtelier, { loading: closing }] = useMutation(CLOSE_ATELIER);
  const [confirmClose, setConfirmClose] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isReady && user && !enabled) router.replace("/dashboard");
  }, [isReady, user, enabled, router]);

  const atelier = data?.atelier;
  const canSeeActivity =
    rolesOn &&
    !!atelier &&
    (atelier.isOwner ||
      (atelier.viewerPermissions ?? []).includes("manage_members") ||
      (atelier.viewerPermissions ?? []).includes("manage_roles"));

  const canSeeInsights =
    !!atelier &&
    (atelier.isOwner ||
      (atelier.viewerPermissions ?? []).includes("see_insights"));

  const canSeeFinance =
    financeOn &&
    !!atelier &&
    (atelier.isOwner ||
      (atelier.viewerPermissions ?? []).includes("manage_finance"));

  const save = async (input: AtelierInput) => {
    try {
      await updateAtelier({ variables: { id, input } });
      toast.success("Atelier saved");
    } catch (e) {
      toast.error(serverErrorMessage(e, SAVE_FAILED));
    }
  };

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return;
    try {
      await updateLogo({ variables: { id, file } });
      toast.success("Logo updated");
    } catch (e) {
      toast.error(serverErrorMessage(e, SAVE_FAILED));
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const close = async () => {
    try {
      await closeAtelier({ variables: { id } });
      await apolloClient.clearStore();
      window.location.assign("/dashboard");
    } catch (e) {
      toast.error(serverErrorMessage(e, SAVE_FAILED));
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-6">
        {loading || !atelier ? (
          error ? (
            <GlassCard variant="solid" className="p-6" role="alert">
              {serverErrorMessage(error, "Couldn't load this atelier.")}
            </GlassCard>
          ) : (
            <Skeleton className="h-96 w-full rounded-2xl" />
          )
        ) : (
          <>
            <header>
              <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
                Atelier
              </p>
              <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
                {atelier.name}
              </h1>
            </header>

            <GlassCard variant="solid" className="flex items-center gap-4 p-5">
              {atelier.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- ImageKit URL, already sized by the CDN
                <img
                  src={atelier.logoUrl}
                  alt={`${atelier.name} logo`}
                  className="size-16 rounded-xl object-cover"
                />
              ) : (
                <div className="bg-secondary size-16 rounded-xl" aria-hidden />
              )}
              {atelier.isOwner && (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    id="atelier-logo"
                    onChange={(e) => void uploadLogo(e.target.files?.[0])}
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileRef.current?.click()}
                    loading={uploading}
                    loadingLabel="Uploading..."
                  >
                    {atelier.logoUrl ? "Change logo" : "Add a logo"}
                  </Button>
                </>
              )}
            </GlassCard>

            <GlassCard variant="solid" className="p-2">
              <MenuItem
                href={`/ateliers/${atelier.id}/members`}
                icon={Users}
                label="Members"
                description="Who is in the atelier, and leaving it"
                chevron
              />
              <MenuItem
                href={`/ateliers/${atelier.id}/roles`}
                icon={ShieldCheck}
                label="Roles"
                description="What each person can see and do"
                chevron
              />
              <MenuItem
                href={`/ateliers/${atelier.id}/invites`}
                icon={UserPlus}
                label="Invite people"
                description="Send a link to join with a role"
                chevron
              />
              {teamProductionOn && (
                <MenuItem
                  href={`/ateliers/${atelier.id}/stage-templates`}
                  icon={ListOrdered}
                  label="Stage templates"
                  description="How your orders move from fabric to ready"
                  chevron
                />
              )}
              {canSeeInsights && (
                <MenuItem
                  href={`/ateliers/${atelier.id}/insights`}
                  icon={ChartNoAxesColumn}
                  label="Insights"
                  description="Workload, speed and on-time work per member"
                  chevron
                />
              )}
              {canSeeFinance && (
                <MenuItem
                  href={`/ateliers/${atelier.id}/finance`}
                  icon={Wallet}
                  label="Finance"
                  description="Payments, payouts and costs"
                  chevron
                />
              )}
              {canSeeActivity && (
                <MenuItem
                  href={`/ateliers/${atelier.id}/activity`}
                  icon={History}
                  label="Activity"
                  description="Who changed roles and access"
                  chevron
                />
              )}
            </GlassCard>

            {atelier.isOwner ? (
              <GlassCard variant="solid" className="p-6">
                <AtelierForm
                  initial={{
                    name: atelier.name,
                    city: atelier.city,
                    description: atelier.description,
                  }}
                  submitLabel="Save changes"
                  saving={saving}
                  onSubmit={(input) => void save(input)}
                />
              </GlassCard>
            ) : (
              <GlassCard variant="solid" className="text-p1 space-y-2 p-6">
                {atelier.city && <p>{atelier.city}</p>}
                {atelier.description && <p>{atelier.description}</p>}
              </GlassCard>
            )}

            {atelier.isOwner && (
              <section aria-labelledby="atelier-payouts">
                <h2
                  id="atelier-payouts"
                  className="text-copper text-p2 mb-3 font-semibold tracking-[0.18em] uppercase"
                >
                  Payout account
                </h2>
                {activeAtelierId(user) === atelier.id ? (
                  <PayoutAccountManager />
                ) : (
                  <GlassCard variant="solid" className="space-y-4 p-6">
                    <p className="text-p1">
                      Payments for {atelier.name}&apos;s orders go to the
                      atelier&apos;s own MoMo account. Switch to the atelier to
                      set it up.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() =>
                        void switchContextAndReload(
                          "organization",
                          atelier.id,
                          `/ateliers/${atelier.id}`
                        )
                      }
                    >
                      Switch to {atelier.name}
                    </Button>
                  </GlassCard>
                )}
              </section>
            )}

            {atelier.isOwner && (
              <section>
                <p className="text-status-error text-p2 mb-3 font-semibold tracking-[0.18em] uppercase">
                  Danger zone
                </p>
                <Button
                  variant="outline"
                  className="text-status-error-fg w-full"
                  onClick={() => setConfirmClose(true)}
                >
                  Close atelier
                </Button>
              </section>
            )}

            <Dialog open={confirmClose} onOpenChange={setConfirmClose}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Close {atelier.name}?</DialogTitle>
                  <DialogDescription>
                    Every member loses access and the atelier leaves their
                    switcher.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmClose(false)}
                  >
                    Keep it
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => void close()}
                    loading={closing}
                    loadingLabel="Closing..."
                  >
                    Close atelier
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </AppShell>
  );
}
