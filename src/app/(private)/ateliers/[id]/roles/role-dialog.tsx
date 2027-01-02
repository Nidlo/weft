"use client";

import { useState } from "react";

import { ATELIER_PERMISSION_LABELS } from "@/lib/atelier-permissions";
import type { AtelierRoleInput, GqlAtelierRole } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface RoleDialogProps {
  open: boolean;
  /** The role being edited; null creates a new one. */
  role: GqlAtelierRole | null;
  /** Keys the viewer may give; the others show but can't be ticked. */
  grantable: string[];
  onOpenChange: (open: boolean) => void;
  /** Resolves when saved; rejects with the message to show. */
  onSave: (input: AtelierRoleInput) => Promise<void>;
}

/** Name a role and tick what it allows. Reset each time it opens. */
export function RoleDialog({
  open,
  role,
  grantable,
  onOpenChange,
  onSave,
}: RoleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <RoleForm
            role={role}
            grantable={grantable}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RoleForm({
  role,
  grantable,
  onCancel,
  onSave,
}: Omit<RoleDialogProps, "open" | "onOpenChange"> & { onCancel: () => void }) {
  const [name, setName] = useState(role?.name ?? "");
  const [permissions, setPermissions] = useState<string[]>(
    role?.permissions ?? []
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (key: string, checked: boolean) =>
    setPermissions((current) =>
      checked ? [...current, key] : current.filter((k) => k !== key)
    );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Give the role a name of 2 to 60 characters");
      return;
    }
    if (permissions.length === 0) {
      setError("Pick at least one permission from the list");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), permissions });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <DialogHeader>
        <DialogTitle>{role ? `Edit ${role.name}` : "New role"}</DialogTitle>
        <DialogDescription>
          Everyone with this role gets these permissions at once.
        </DialogDescription>
      </DialogHeader>

      <Field htmlFor="role-name" label="Role name" required>
        <Input
          value={name}
          maxLength={60}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          className="h-11"
        />
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-p1 mb-2 font-medium">What it allows</legend>
        {Object.entries(ATELIER_PERMISSION_LABELS).map(([key, label]) => {
          const id = `permission-${key}`;
          const allowed = grantable.includes(key);
          return (
            <div key={key} className="flex items-center gap-3">
              <Checkbox
                id={id}
                checked={permissions.includes(key)}
                disabled={!allowed}
                onCheckedChange={(checked) => toggle(key, checked === true)}
              />
              <label
                htmlFor={id}
                className="text-p1 cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
                aria-disabled={!allowed || undefined}
              >
                {label}
              </label>
            </div>
          );
        })}
      </fieldset>

      {error && (
        <p role="alert" className="text-status-error-fg text-p1">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} loadingLabel="Saving...">
          Save role
        </Button>
      </DialogFooter>
    </form>
  );
}
