"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { getStatusConfig, STEP_STATUSES } from "@/lib/utils/order";
import type { GqlStageTemplate, StageTemplateInput } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface StageTemplateDialogProps {
  open: boolean;
  /** The template being edited; null creates a new one. */
  template: GqlStageTemplate | null;
  onOpenChange: (open: boolean) => void;
  /** Resolves when saved; rejects with the message to show. */
  onSave: (input: StageTemplateInput) => Promise<void>;
}

interface Row {
  key: number;
  name: string;
  mapsTo: string;
}

const NIDLO_ROWS = STEP_STATUSES.map((status) => ({
  name: getStatusConfig(status).label,
  mapsTo: status,
}));

/** Name a template and list its stages in order. Reset each time it opens. */
export function StageTemplateDialog({
  open,
  template,
  onOpenChange,
  onSave,
}: StageTemplateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {open && (
          <TemplateForm
            template={template}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TemplateForm({
  template,
  onCancel,
  onSave,
}: Omit<StageTemplateDialogProps, "open" | "onOpenChange"> & {
  onCancel: () => void;
}) {
  const [name, setName] = useState(template?.name ?? "");
  const [rows, setRows] = useState<Row[]>(() =>
    (template?.steps ?? NIDLO_ROWS).map((step, key) => ({
      key,
      name: step.name,
      mapsTo: step.mapsTo,
    }))
  );
  const [nextKey, setNextKey] = useState(rows.length);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const change = (key: number, patch: Partial<Row>) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );

  const move = (index: number, by: -1 | 1) =>
    setRows((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  const add = () => {
    setRows((current) => [
      ...current,
      { key: nextKey, name: "", mapsTo: current.at(-1)?.mapsTo ?? "ready" },
    ]);
    setNextKey((k) => k + 1);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Give the template a name of up to 60 characters");
      return;
    }
    if (rows.some((row) => !row.name.trim())) {
      setError("Give each stage a name of up to 40 characters");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        steps: rows.map((row) => ({
          name: row.name.trim(),
          mapsTo: row.mapsTo,
        })),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <DialogHeader>
        <DialogTitle>
          {template ? `Edit ${template.name}` : "New template"}
        </DialogTitle>
        <DialogDescription>
          List your stages in order. Each one counts as a step of the order, so
          the client&apos;s updates and payments stay on track.
        </DialogDescription>
      </DialogHeader>

      <Field htmlFor="template-name" label="Template name" required>
        <Input
          id="template-name"
          value={name}
          maxLength={60}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          className="h-11"
        />
      </Field>

      <ol className="space-y-3">
        {rows.map((row, index) => (
          <li key={row.key} className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1 basis-40">
              <label
                htmlFor={`stage-${row.key}`}
                className="text-p2 text-muted-foreground"
              >
                Stage {index + 1}
              </label>
              <Input
                id={`stage-${row.key}`}
                value={row.name}
                maxLength={40}
                autoComplete="off"
                enterKeyHint="next"
                onChange={(e) => change(row.key, { name: e.target.value })}
                className="mt-1 h-11"
              />
            </div>
            <Select
              value={row.mapsTo}
              onValueChange={(mapsTo) => change(row.key, { mapsTo })}
            >
              <SelectTrigger
                aria-label={`Stage ${index + 1} counts as`}
                className="h-11 w-36"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STEP_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {getStatusConfig(status).label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Move stage ${index + 1} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp className="size-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Move stage ${index + 1} down`}
                disabled={index === rows.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown className="size-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove stage ${index + 1}`}
                disabled={rows.length <= 5}
                onClick={() =>
                  setRows((current) =>
                    current.filter((other) => other.key !== row.key)
                  )
                }
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
          </li>
        ))}
      </ol>

      <Button
        type="button"
        variant="outline"
        onClick={add}
        disabled={rows.length >= 20}
      >
        <Plus className="size-4" aria-hidden />
        Add stage
      </Button>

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
          Save template
        </Button>
      </DialogFooter>
    </form>
  );
}
