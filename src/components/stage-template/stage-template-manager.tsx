"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { STAGE_TEMPLATES } from "@/lib/graphql/queries/stage-template";
import {
  CREATE_STAGE_TEMPLATE,
  DELETE_STAGE_TEMPLATE,
  SET_DEFAULT_STAGE_TEMPLATE,
  UPDATE_STAGE_TEMPLATE,
} from "@/lib/graphql/mutations/stage-template";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { getStatusConfig, STEP_STATUSES } from "@/lib/utils/order";
import type { GqlStageTemplate, StageTemplateInput } from "@/types/graphql";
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
import { StageTemplateDialog } from "./stage-template-dialog";

const SAVE_FAILED = "Couldn't save the template. Try again.";

interface StageTemplateManagerProps {
  /** The atelier whose templates these are; omitted for the viewer's own. */
  atelierId?: string;
  canEdit: boolean;
  skip?: boolean;
}

/** Lists stage templates, with Nidlo's stages first, and edits them. */
export function StageTemplateManager({
  atelierId,
  canEdit,
  skip = false,
}: StageTemplateManagerProps) {
  const variables = { atelierId: atelierId ?? null };
  const { data, error } = useQuery<{ stageTemplates: GqlStageTemplate[] }>(
    STAGE_TEMPLATES,
    { variables, skip }
  );
  const refetchQueries = [{ query: STAGE_TEMPLATES, variables }];
  const [createTemplate] = useMutation(CREATE_STAGE_TEMPLATE, {
    refetchQueries,
  });
  const [updateTemplate] = useMutation(UPDATE_STAGE_TEMPLATE, {
    refetchQueries,
  });
  const [deleteTemplate] = useMutation(DELETE_STAGE_TEMPLATE, {
    refetchQueries,
  });
  const [setDefault] = useMutation(SET_DEFAULT_STAGE_TEMPLATE, {
    refetchQueries,
  });
  const [editing, setEditing] = useState<GqlStageTemplate | "new" | null>(null);
  const [deleting, setDeleting] = useState<GqlStageTemplate | null>(null);
  const [working, setWorking] = useState(false);

  const templates = data?.stageTemplates ?? [];
  const nidloIsDefault = !templates.some((t) => t.isDefault);

  const save = async (input: StageTemplateInput) => {
    try {
      if (editing === "new") {
        await createTemplate({ variables: { ...variables, input } });
        toast.success(`${input.name} was created`);
      } else if (editing) {
        await updateTemplate({ variables: { id: editing.id, input } });
        toast.success(`${input.name} was saved`);
      }
      setEditing(null);
    } catch (e) {
      throw new Error(serverErrorMessage(e, SAVE_FAILED));
    }
  };

  const makeDefault = async (template: GqlStageTemplate | null) => {
    try {
      await setDefault({
        variables: { ...variables, templateId: template?.id ?? null },
      });
      toast.success(`New orders now use ${template?.name ?? "Nidlo stages"}`);
    } catch (e) {
      toast.error(serverErrorMessage(e, SAVE_FAILED));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setWorking(true);
    try {
      await deleteTemplate({ variables: { id: deleting.id } });
      toast.success(`${deleting.name} was deleted`);
      setDeleting(null);
    } catch (e) {
      toast.error(serverErrorMessage(e, "Couldn't delete the template."));
    } finally {
      setWorking(false);
    }
  };

  if (error) {
    return (
      <GlassCard variant="solid" className="p-6" role="alert">
        {serverErrorMessage(error, "Couldn't load the stage templates.")}
      </GlassCard>
    );
  }
  if (!data) return <Skeleton className="h-96 w-full rounded-2xl" />;

  return (
    <div className="space-y-3">
      {canEdit && (
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4" aria-hidden />
          New template
        </Button>
      )}

      <ul className="space-y-3">
        <TemplateCard
          name="Nidlo stages"
          isDefault={nidloIsDefault}
          stepNames={STEP_STATUSES.map((s) => getStatusConfig(s).label)}
          onMakeDefault={
            canEdit && !nidloIsDefault ? () => makeDefault(null) : undefined
          }
        />
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            name={template.name}
            isDefault={template.isDefault}
            stepNames={template.steps.map((step) => step.name)}
            onMakeDefault={
              canEdit && !template.isDefault
                ? () => makeDefault(template)
                : undefined
            }
            onEdit={canEdit ? () => setEditing(template) : undefined}
            onDelete={canEdit ? () => setDeleting(template) : undefined}
          />
        ))}
      </ul>

      <StageTemplateDialog
        open={editing !== null}
        template={editing === "new" ? null : editing}
        onOpenChange={(open) => !open && setEditing(null)}
        onSave={save}
      />

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>
              Orders already using it keep their stages. New orders use your
              default.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmDelete()}
              loading={working}
              loadingLabel="Deleting..."
            >
              Delete template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TemplateCard({
  name,
  isDefault,
  stepNames,
  onMakeDefault,
  onEdit,
  onDelete,
}: {
  name: string;
  isDefault: boolean;
  stepNames: string[];
  onMakeDefault?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <li>
      <GlassCard variant="solid" className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-display text-h4 flex-1 font-semibold tracking-tight">
            {name}
          </h2>
          {isDefault && <Badge variant="outline">Default</Badge>}
        </div>
        <p className="text-muted-foreground text-p2 mt-2">
          {stepNames.join(" > ")}
        </p>
        {(onMakeDefault || onEdit || onDelete) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {onMakeDefault && (
              <Button size="sm" variant="outline" onClick={onMakeDefault}>
                Make default
              </Button>
            )}
            {onEdit && (
              <Button size="sm" variant="outline" onClick={onEdit}>
                Edit
              </Button>
            )}
            {onDelete && (
              <Button size="sm" variant="ghost" onClick={onDelete}>
                Delete
              </Button>
            )}
          </div>
        )}
      </GlassCard>
    </li>
  );
}
