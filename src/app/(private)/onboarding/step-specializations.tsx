"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { motion, useReducedMotion } from "motion/react";
import { Plus, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { useOnboardingStore } from "@/lib/stores/onboarding";
import { useSpecializations } from "@/lib/hooks/use-specializations";
import { CREATE_SPECIALIZATION } from "@/lib/graphql/mutations/lookup";
import { GET_SPECIALIZATIONS } from "@/lib/graphql/queries/designer";
import type { CreateSpecializationData } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/ui/glass-card";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const CHIP_FOCUS =
  "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

export function StepSpecializations() {
  const { specializations: selected, setField } = useOnboardingStore();
  const { specializations: allSpecs, loading } = useSpecializations();
  const [search, setSearch] = useState("");
  const [createSpecialization, { loading: creating }] = useMutation(
    CREATE_SPECIALIZATION,
    { refetchQueries: [{ query: GET_SPECIALIZATIONS }] }
  );
  const reduced = useReducedMotion();

  const filtered = allSpecs.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  const toggle = (slug: string) => {
    if (selected.includes(slug)) {
      setField(
        "specializations",
        selected.filter((s) => s !== slug)
      );
    } else {
      setField("specializations", [...selected, slug]);
    }
  };

  const getSpecName = (slug: string) =>
    allSpecs.find((s) => s.slug === slug)?.name ?? slug;

  const handleAddCustom = async () => {
    const name = search.trim();
    if (name.length < 2) return;

    try {
      const { data } = await createSpecialization({ variables: { name } });
      const result = data as CreateSpecializationData | undefined;

      if (result?.createSpecialization) {
        const newSlug = result.createSpecialization.slug;
        if (!selected.includes(newSlug)) {
          setField("specializations", [...selected, newSlug]);
        }
        setSearch("");
        toast.success(`Added "${result.createSpecialization.name}"`);
      }
    } catch (error) {
      toast.error(
        serverErrorMessage(
          error,
          "Couldn't add that specialization. Try again."
        )
      );
    }
  };

  const canAddCustom =
    search.trim().length >= 2 && filtered.length === 0 && !creating;

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-h4 font-semibold tracking-tight">
            What do you specialize in?
          </h2>
          <p className="text-muted-foreground text-p1 mt-1">
            Pick at least one. Clients filter designers by these - the more
            relevant tags, the more inquiries.
          </p>
        </div>
      </div>

      <div className="relative">
        <Search
          className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden
        />
        <Input
          placeholder="Search Kaba & Slit, Wedding gown, Agbada..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search specializations"
          className="h-11 pl-9"
        />
      </div>

      {loading ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-28 rounded-full" />
          ))}
        </div>
      ) : (
        <>
          {selected.length > 0 && (
            <div>
              <p className="text-muted-foreground text-p2 mb-3 font-semibold tracking-[0.16em] uppercase">
                {selected.length} selected
              </p>
              <div className="flex flex-wrap gap-2">
                {selected.map((slug) => (
                  <motion.button
                    key={slug}
                    type="button"
                    onClick={() => toggle(slug)}
                    initial={reduced ? false : { scale: 0.9 }}
                    animate={{ scale: 1 }}
                    aria-label={`Remove ${getSpecName(slug)}`}
                    className={cn(
                      "bg-foreground text-background text-p1 inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 font-medium",
                      "hover:bg-foreground/85 transition-colors duration-200",
                      CHIP_FOCUS
                    )}
                  >
                    {getSpecName(slug)}
                    <X className="size-3.5" aria-hidden />
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          <div>
            {selected.length > 0 && (
              <p className="text-muted-foreground text-p2 mb-3 font-semibold tracking-[0.16em] uppercase">
                Add more
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {filtered.map((spec, i) => {
                const isSelected = selected.includes(spec.slug);
                if (isSelected) return null;
                return (
                  <motion.button
                    key={spec.id}
                    type="button"
                    onClick={() => toggle(spec.slug)}
                    initial={reduced ? false : { y: 4 }}
                    animate={{ y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: reduced ? 0 : Math.min(i, 12) * 0.02,
                    }}
                    className={cn(
                      "border-border bg-card text-p1 inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 font-medium",
                      "hover:border-foreground/30 transition-colors duration-200 hover:shadow-(--shadow-1)",
                      CHIP_FOCUS
                    )}
                  >
                    <Plus className="text-copper size-3.5" aria-hidden />
                    {spec.name}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 && search.trim().length > 0 && (
            <GlassCard variant="ghost" className="p-4 text-center">
              <p className="text-muted-foreground text-p1">
                No matches for{" "}
                <span className="text-foreground font-medium">
                  &ldquo;{search}&rdquo;
                </span>
              </p>
              {canAddCustom && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddCustom}
                  loading={creating}
                  loadingLabel="Adding..."
                  className="mt-3 h-11"
                >
                  <Plus className="size-4" aria-hidden />
                  {`Add "${search.trim()}" as new specialization`}
                </Button>
              )}
            </GlassCard>
          )}
        </>
      )}
    </div>
  );
}
