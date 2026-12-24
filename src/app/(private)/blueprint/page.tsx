"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useBlueprintStore } from "@/lib/stores/blueprint";
import { CREATE_ORDER } from "@/lib/graphql/mutations/order";
import {
  useCreateBlueprintDraft,
  useBlueprintDraft,
  useReviseBlueprintDraft,
} from "@/lib/hooks/use-blueprint-drafts";
import { useSearchClients } from "@/lib/hooks/use-orders";
import { draftToStoreFields } from "@/lib/utils/draft-to-store";
import type {
  CreateOrderData,
  BlueprintData,
  DesignerData,
} from "@/types/graphql";
import { GET_DESIGNER } from "@/lib/graphql/queries/designer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/ui/glass-card";
import { OnboardingShell } from "@/components/shared/onboarding-shell";
import { StepGarment } from "./step-garment";
import { StepDesign } from "./step-design";
import { StepReferenceImages } from "./step-reference-images";
import { StepFabric } from "./step-fabric";
import { StepMeasurements } from "./step-measurements";
import { StepBudget } from "./step-budget";
import { StepReview } from "./step-review";

const STEPS = [
  "Garment",
  "Design",
  "References",
  "Fabric",
  "Fit",
  "Budget",
  "Review",
] as const;

function BlueprintLoading() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <Skeleton className="mx-auto h-4 w-40" />
        <Skeleton className="mx-auto mt-2 h-10 w-72 max-w-full" />
        <Skeleton className="mx-auto mt-2 h-5 w-48" />
        <Skeleton className="mt-8 h-8 w-full rounded-full" />
        <Skeleton className="mt-8 h-125 w-full rounded-xl" />
      </div>
    </AppShell>
  );
}

function BlueprintWizard() {
  const { user, isReady } = useAuthGuard();
  const router = useRouter();
  const searchParams = useSearchParams();
  const designerSlug = searchParams.get("designer");
  const atelierId = searchParams.get("atelier");
  // When a designer pitches a design TO a client, the wizard is opened
  // with ?pitchClient=<userId>. That flips the draft's initiator role to
  // "designer" and the counterparty to that client.
  const pitchClientId = searchParams.get("pitchClient");
  // Revise mode: ?reviseDraft=<id> reopens the wizard pre-filled from an
  // existing draft so the reviser edits the spec itself, then submits the
  // edit as a new revision instead of creating an order.
  const reviseDraftId = searchParams.get("reviseDraft");

  const store = useBlueprintStore();
  const { step, setStep, setField, reset } = store;

  const [createOrder, { loading: submitting }] =
    useMutation<CreateOrderData>(CREATE_ORDER);
  const { createBlueprintDraft, loading: savingDraft } =
    useCreateBlueprintDraft();
  const { reviseBlueprintDraft, loading: revising } = useReviseBlueprintDraft();
  const { draft: reviseDraft } = useBlueprintDraft(reviseDraftId ?? "");

  // One-shot hydration from the draft. The ref guard stops a re-render
  // (or the user editing fields) from being clobbered by a second
  // hydration pass once the draft query resolves / refetches.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!reviseDraftId || !reviseDraft || hydratedRef.current) return;
    hydratedRef.current = true;
    const fields = draftToStoreFields(reviseDraft);
    (Object.keys(fields) as (keyof typeof fields)[]).forEach((k) => {
      const v = fields[k];
      if (v !== undefined) {
        // setField is typed per-key; the loop erases the narrowing.
        setField(k, v as never);
      }
    });
    setStep(0);
  }, [reviseDraftId, reviseDraft, setField, setStep]);

  // The URL names the designer by slug; orders and drafts need their user
  // id, so resolve it once here.
  const { data: designerData, error: designerError } = useQuery<DesignerData>(
    GET_DESIGNER,
    { variables: { slug: designerSlug ?? "" }, skip: !designerSlug }
  );
  const resolvedDesignerId = designerData?.designer?.id ?? null;
  // A blueprint saved on this device for another designer must not be sent
  // to the one in the URL. Older saved blueprints kept the slug in
  // designerId, so fall back to it.
  const savedSlug = store.designerSlug || store.designerId;
  const designerChanged =
    !!designerSlug &&
    savedSlug !== "" &&
    savedSlug !== designerSlug &&
    savedSlug !== resolvedDesignerId;

  useEffect(() => {
    if (!designerSlug || !resolvedDesignerId || designerChanged) return;
    if (store.designerId !== resolvedDesignerId) {
      setField("designerId", resolvedDesignerId);
    }
    if (store.designerSlug !== designerSlug) {
      setField("designerSlug", designerSlug);
    }
  }, [
    designerSlug,
    resolvedDesignerId,
    designerChanged,
    store.designerId,
    store.designerSlug,
    setField,
  ]);

  // Fresh entry to the wizard with no context = clear any stale state
  // a previous session persisted to localStorage. Without this, a
  // user who quit mid-flow without "Save as draft" would see the old
  // blueprint resurrect on the next visit, including when they were
  // pitching to a different client. One-shot via ref so a later URL
  // change inside the same mount doesn't wipe in-progress work.
  const resetRef = useRef(false);
  useEffect(() => {
    if (resetRef.current) return;
    resetRef.current = true;
    if (!reviseDraftId && !pitchClientId && !designerSlug) {
      reset();
    }
  }, [reviseDraftId, pitchClientId, designerSlug, reset]);

  if (!isReady || !user) {
    return <BlueprintLoading />;
  }

  // Designer with no client picked + no designer slug + no draft to
  // revise has nothing to build a blueprint against. Route them
  // through a client picker first so we always have a counterpartyId
  // before the wizard mutates anything. Without this gate, the wizard
  // would render in client mode, leak the designer's own measurements,
  // and crash on submit with `designerId: ""` against the non-null
  // CreateOrderInput.designerId.
  if (user.isDesigner && !pitchClientId && !reviseDraftId && !designerSlug) {
    return <DesignerClientPicker />;
  }

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const canProceed = (): boolean => {
    switch (step) {
      case 0: // Garment & Occasion
        return (
          store.garmentType !== "" &&
          (store.garmentType !== "other" ||
            store.garmentTypeOther.trim().length > 0) &&
          store.occasion !== ""
        );
      case 1: // Design Details
        return (
          Object.keys(store.designDetails).length > 0 ||
          store.additionalDetails.length > 0 ||
          store.freeText.trim().length > 0
        );
      case 2: // Reference Images (optional)
        return true;
      case 3: // Fabric
        return (
          store.fabricType !== "" &&
          (store.fabricType !== "other" ||
            store.fabricTypeOther.trim().length > 0)
        );
      case 4: // Measurements
        return store.measurementId !== "";
      case 5: // Budget & Timeline
        return (
          Number(store.budgetMin) > 0 &&
          Number(store.budgetMax) >= Number(store.budgetMin) &&
          store.deadline !== ""
        );
      default:
        return true;
    }
  };

  const buildBlueprint = (): BlueprintData => {
    const blueprint: BlueprintData = {
      garment_type: store.garmentType,
      occasion: store.occasion,
      design_details: store.designDetails as Record<string, string | string[]>,
      fabric_type: store.fabricType,
    };

    if (store.garmentTypeOther)
      blueprint.garment_type_other = store.garmentTypeOther;
    if (store.additionalDetails.length > 0)
      blueprint.additional_details = store.additionalDetails;
    if (store.freeText) blueprint.free_text = store.freeText;
    if (store.referenceImages.length > 0) {
      blueprint.reference_images = store.referenceImages.map((img) => img.url);
      // Carry the ImageKit publicIds alongside the URLs so the server
      // can delete the assets if the order is cancelled or the
      // reference list is edited later. Without these the upload would
      // leak permanently on the CDN.
      blueprint.reference_image_public_ids = store.referenceImages
        .map((img) => img.publicId)
        .filter((id) => id !== "");
    }
    if (store.fabricTypeOther)
      blueprint.fabric_type_other = store.fabricTypeOther;
    if (store.fabricColour) blueprint.fabric_colour = store.fabricColour;
    if (store.fabricColourHex)
      blueprint.fabric_colour_hex = store.fabricColourHex;
    if (store.clientProvidingFabric) blueprint.client_providing_fabric = true;
    if (store.fabricNotes) blueprint.fabric_notes = store.fabricNotes;

    return blueprint;
  };

  const handleReviseDraft = async () => {
    if (!reviseDraftId) return;
    try {
      const blueprint = buildBlueprint();
      const budgetMin = store.budgetMin
        ? Math.round(Number(store.budgetMin) * 100)
        : undefined;
      const budgetMax = store.budgetMax
        ? Math.round(Number(store.budgetMax) * 100)
        : undefined;

      const updated = await reviseBlueprintDraft({
        draftId: reviseDraftId,
        blueprint,
        budgetMin,
        budgetMax,
        proposedDeadline: store.deadline || undefined,
        message: store.notes || undefined,
      });

      if (updated) {
        reset();
        toast.success("Revision sent back to the other party.");
        router.push(`/drafts/${reviseDraftId}`);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message.toLowerCase() : "";
      toast.error(
        raw.includes("turn")
          ? "It is the other party's turn right now, so you can't revise yet."
          : raw.includes("network") || raw.includes("fetch")
            ? "We couldn't reach the server. Check your connection and try again."
            : "We couldn't send your revision. Please review your details and try again."
      );
    }
  };

  const designerNotReady = !pitchClientId && !store.designerId;

  const handleSaveAsDraft = async () => {
    if (designerNotReady) {
      toast.error("Still loading the designer. Try again in a moment.");
      return;
    }
    try {
      const blueprint = buildBlueprint();
      const budgetMin = store.budgetMin
        ? Math.round(Number(store.budgetMin) * 100)
        : undefined;
      const budgetMax = store.budgetMax
        ? Math.round(Number(store.budgetMax) * 100)
        : undefined;

      const draft = await createBlueprintDraft({
        counterpartyId: pitchClientId ?? store.designerId,
        initiatorRole: pitchClientId ? "designer" : "client",
        blueprint,
        budgetMin,
        budgetMax,
        proposedDeadline: store.deadline || undefined,
        message: store.notes || undefined,
      });

      if (draft) {
        reset();
        toast.success("Saved as a draft. You can collaborate on it now.");
        router.push(`/drafts/${draft.id}`);
      }
    } catch {
      toast.error(
        "We couldn't save the draft. Please review your details and try again."
      );
    }
  };

  const handleSubmit = async () => {
    if (designerNotReady) {
      toast.error("Still loading the designer. Try again in a moment.");
      return;
    }
    try {
      const blueprint = buildBlueprint();

      // Convert GHS to pesewas
      const budgetMinPesewas = Math.round(Number(store.budgetMin) * 100);
      const budgetMaxPesewas = Math.round(Number(store.budgetMax) * 100);

      const { data } = await createOrder({
        variables: {
          input: {
            designerId: store.designerId,
            atelierId: atelierId ?? undefined,
            measurementId: store.measurementId || undefined,
            blueprint,
            budgetMin: budgetMinPesewas,
            budgetMax: budgetMaxPesewas,
            deadline: store.deadline,
            notes: store.notes || undefined,
          },
        },
      });

      if (data?.createOrder) {
        reset();
        toast.success("Order submitted successfully!");
        router.push("/dashboard");
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message.toLowerCase() : "";
      let friendly =
        "We couldn't submit your order. Please review your details and try again.";
      if (
        raw.includes("not accepting") ||
        raw.includes("isacceptingorders") ||
        raw.includes("not available")
      ) {
        friendly =
          "This designer isn't accepting new orders right now. Try a different designer or check back later.";
      } else if (
        raw.includes("network") ||
        raw.includes("fetch") ||
        raw.includes("failed to fetch")
      ) {
        friendly =
          "We couldn't reach the server. Check your connection and try again.";
      } else if (raw.includes("validation") || raw.includes("invalid")) {
        friendly =
          "Some details look invalid. Please review each step and try again.";
      }
      toast.error(friendly);
    }
  };

  if (designerSlug && designerError) {
    return (
      <AppShell>
        <GlassCard variant="solid" className="mx-auto max-w-md p-8 text-center">
          <h1 className="text-display text-h3 font-semibold tracking-tight">
            We couldn&apos;t load this designer
          </h1>
          <p className="text-muted-foreground text-p1 mt-2">
            Check the link, or find the designer again from search.
          </p>
          <Button className="mt-5" onClick={() => router.push("/search")}>
            Find a designer
          </Button>
        </GlassCard>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Dialog open={designerChanged}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Start a new blueprint?</DialogTitle>
            <DialogDescription>
              You have an unfinished blueprint for a different designer.
              Starting one for{" "}
              {designerData?.designer?.fullName ?? "this designer"} clears it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                router.replace(
                  `/blueprint?designer=${encodeURIComponent(store.designerSlug || store.designerId)}`
                )
              }
            >
              Keep my blueprint
            </Button>
            <Button onClick={() => reset()}>Start a new one</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="[--wizard-bar-bottom:calc(4rem+env(safe-area-inset-bottom))] md:[--wizard-bar-bottom:0px]">
        <OnboardingShell
          eyebrow={reviseDraftId ? "Revise draft" : "Custom order"}
          title={
            reviseDraftId ? "Revise this blueprint." : "Build your blueprint."
          }
          steps={STEPS}
          step={step}
          onBack={handleBack}
          onNext={handleNext}
          onComplete={reviseDraftId ? handleReviseDraft : handleSubmit}
          // Tapping a completed node jumps back to it (review-and-revise
          // is common when building a blueprint). Guarded to earlier steps
          // only - forward skipping stays blocked by canProceed/Next.
          onStepSelect={(i) => {
            if (i < step) setStep(i);
          }}
          canProceed={canProceed()}
          saving={reviseDraftId ? revising : submitting}
          completeLabel={reviseDraftId ? "Send revision" : "Confirm & submit"}
          tourPrefix="newOrder"
        >
          {step === 0 && <StepGarment />}
          {step === 1 && <StepDesign />}
          {step === 2 && <StepReferenceImages />}
          {step === 3 && <StepFabric />}
          {step === 4 && <StepMeasurements clientId={pitchClientId} />}
          {step === 5 && <StepBudget />}
          {step === 6 && (
            <StepReview
              onEditStep={setStep}
              // No "Save as draft" secondary action in revise mode - the
              // primary CTA already submits the edit as a revision.
              onSaveAsDraft={reviseDraftId ? undefined : handleSaveAsDraft}
              savingDraft={savingDraft}
              draftCtaLabel={
                pitchClientId
                  ? "Send as a pitch draft"
                  : "Save as draft instead"
              }
            />
          )}
        </OnboardingShell>
      </div>
    </AppShell>
  );
}

function DesignerClientPicker() {
  const router = useRouter();
  const { searchClients, results, loading } = useSearchClients();
  const [q, setQ] = useState("");

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <header>
          <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
            Pitch a design
          </p>
          <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
            Who are you designing this for?
          </h1>
          <p className="text-muted-foreground text-p1 mt-2">
            Pick the client you want to pitch to. The blueprint you build will
            be shared with them as a draft they can revise or accept.
          </p>
        </header>

        <GlassCard className="space-y-3 p-5">
          <Input
            aria-label="Search clients"
            placeholder="Search a client by name or phone"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              searchClients(e.target.value);
            }}
            autoFocus
          />
          <div aria-live="polite">
            {loading && q.length >= 2 && (
              <p className="text-muted-foreground text-p2">Searching...</p>
            )}
            {!loading && q.length >= 2 && results.length === 0 && (
              <p className="text-muted-foreground text-p2">
                No matches. Try a different name or phone.
              </p>
            )}
          </div>
          <ul className="divide-y">
            {results.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="hover:bg-muted/50 focus-visible:ring-ring focus-visible:ring-offset-background text-p1 flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  onClick={() => router.push(`/blueprint?pitchClient=${c.id}`)}
                >
                  <span>{c.fullName ?? c.phone ?? "Client"}</span>
                  <span className="text-muted-foreground text-p2 shrink-0">
                    Start a pitch
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </GlassCard>

        <div className="flex justify-end">
          <Button variant="ghost" onClick={() => router.push("/drafts")}>
            Cancel
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

export default function BlueprintPage() {
  return (
    <Suspense fallback={<BlueprintLoading />}>
      <BlueprintWizard />
    </Suspense>
  );
}
