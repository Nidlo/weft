"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useFeature } from "@/lib/features";
import { ATELIER, ATELIER_ROLES } from "@/lib/graphql/queries/atelier";
import {
  CREATE_ATELIER_ROLE,
  DELETE_ATELIER_ROLE,
  UPDATE_ATELIER_ROLE,
} from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { permissionLabel } from "@/lib/atelier-permissions";
import type {
  AtelierRoleInput,
  GqlAtelier,
  GqlAtelierRole,
} from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RoleDialog } from "./role-dialog";

const SAVE_FAILED = "Couldn't save the role. Try again.";

export default function AtelierRolesPage() {
  const { id } = useParams<{ id: string }>();
  const { isReady } = useAuthGuard({ requireOnboarded: true });
  const enabled = useFeature("ateliers");
  const rolesOn = useFeature("atelier_roles");
  const skip = !isReady || !enabled;
  const { data, error } = useQuery<{ atelierRoles: GqlAtelierRole[] }>(
    ATELIER_ROLES,
    { variables: { atelierId: id }, skip }
  );
  const atelierQuery = useQuery<{ atelier: GqlAtelier }>(ATELIER, {
    variables: { id },
    skip: skip || !rolesOn,
  });
  const refetchQueries = [
    { query: ATELIER_ROLES, variables: { atelierId: id } },
  ];
  const [createRole] = useMutation(CREATE_ATELIER_ROLE, { refetchQueries });
  const [updateRole] = useMutation(UPDATE_ATELIER_ROLE, { refetchQueries });
  const [deleteRole] = useMutation(DELETE_ATELIER_ROLE, { refetchQueries });
  const [editing, setEditing] = useState<GqlAtelierRole | "new" | null>(null);
  const [deleting, setDeleting] = useState<GqlAtelierRole | null>(null);
  const [working, setWorking] = useState(false);

  const held = atelierQuery.data?.atelier?.viewerPermissions ?? [];
  const canManage = rolesOn && held.includes("manage_roles");

  const save = async (input: AtelierRoleInput) => {
    try {
      if (editing === "new") {
        await createRole({ variables: { atelierId: id, input } });
        toast.success(`${input.name} was created`);
      } else if (editing) {
        await updateRole({ variables: { id: editing.id, input } });
        toast.success(`${input.name} was saved`);
      }
      setEditing(null);
    } catch (e) {
      throw new Error(serverErrorMessage(e, SAVE_FAILED));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setWorking(true);
    try {
      await deleteRole({ variables: { id: deleting.id } });
      toast.success(`${deleting.name} was deleted`);
      setDeleting(null);
    } catch (e) {
      toast.error(serverErrorMessage(e, "Couldn't delete the role."));
    } finally {
      setWorking(false);
    }
  };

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
          {canManage && (
            <Button className="mt-4" onClick={() => setEditing("new")}>
              <Plus className="size-4" aria-hidden />
              New role
            </Button>
          )}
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
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-display text-h4 flex-1 font-semibold tracking-tight">
                      {role.name}
                    </h2>
                    {role.isDefault ? (
                      <Badge variant="outline">Default</Badge>
                    ) : (
                      canManage && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditing(role)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-status-error-fg"
                            onClick={() => setDeleting(role)}
                          >
                            Delete
                          </Button>
                        </>
                      )
                    )}
                  </div>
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

        <RoleDialog
          open={editing !== null}
          role={editing === "new" ? null : editing}
          grantable={held}
          onOpenChange={(open) => !open && setEditing(null)}
          onSave={save}
        />

        <Dialog
          open={!!deleting}
          onOpenChange={(open) => !open && setDeleting(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete {deleting?.name}?</DialogTitle>
              <DialogDescription>
                Only a role that nobody holds can be deleted.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => void confirmDelete()}
                loading={working}
                loadingLabel="Deleting..."
              >
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
