"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLazyQuery } from "@apollo/client/react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MY_MEASUREMENTS } from "@/lib/graphql/queries/measurement";
import { useBlueprintStore } from "@/lib/stores/blueprint";
import { firstIncompleteStep } from "@/lib/utils/blueprint-steps";
import { blueprintToStoreFields } from "@/lib/utils/draft-to-store";
import { backOnLabel } from "@/lib/utils/vacation";
import type {
  GqlMeasurement,
  GqlOrderDetail,
  MyMeasurementsData,
} from "@/types/graphql";

function latestOf(measurements: GqlMeasurement[]): GqlMeasurement | undefined {
  return [...measurements].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
  )[0];
}

/**
 * Opens the blueprint wizard filled in from a past order, for the same
 * designer or atelier. Price, deadline and notes belonged to that order, so
 * they start empty; measurements come from the client's latest set.
 */
export function OrderAgainButton({
  order,
}: {
  order: Pick<GqlOrderDetail, "atelierId" | "blueprint" | "designer">;
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [loadMeasurements] = useLazyQuery<MyMeasurementsData>(MY_MEASUREMENTS, {
    fetchPolicy: "network-only",
  });

  const profile = order.designer.designerProfile;
  const slug = profile?.slug;

  if (!slug || !profile.isAcceptingOrders || profile.backOn) {
    const name =
      profile?.displayName ?? order.designer.fullName ?? "This designer";
    return (
      <p className="text-muted-foreground text-p1">
        {profile?.backOn
          ? `${name} is away. ${backOnLabel(profile.backOn)}.`
          : `${name} isn't taking new orders right now.`}
      </p>
    );
  }

  const start = async () => {
    setConfirmOpen(false);
    setStarting(true);

    let measurement: GqlMeasurement | undefined;
    try {
      const { data } = await loadMeasurements();
      measurement = latestOf(data?.myMeasurements ?? []);
    } catch {
      measurement = undefined;
    }

    useBlueprintStore.getState().reset();
    useBlueprintStore.setState({
      ...blueprintToStoreFields(order.blueprint),
      designerId: order.designer.id,
      designerSlug: slug,
      measurementId: measurement?.id ?? "",
      measurementSource: measurement ? "saved_profile" : "",
    });
    const filled = useBlueprintStore.getState();
    filled.setStep(firstIncompleteStep(filled));

    const query = new URLSearchParams({ designer: slug });
    if (order.atelierId) query.set("atelier", order.atelierId);
    router.push(`/blueprint?${query}`);
  };

  const handleClick = () => {
    const { garmentType, occasion } = useBlueprintStore.getState();
    if (garmentType || occasion) {
      setConfirmOpen(true);
      return;
    }
    void start();
  };

  return (
    <>
      <Button
        size="lg"
        className="gap-1.5"
        onClick={handleClick}
        loading={starting}
        loadingLabel="Opening..."
      >
        <RotateCcw className="size-4" aria-hidden />
        Order again
      </Button>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace your unfinished blueprint?</DialogTitle>
            <DialogDescription>
              You have a blueprint you haven&apos;t sent yet. Ordering this
              garment again clears it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Keep my blueprint
            </Button>
            <Button onClick={() => void start()}>Replace it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
