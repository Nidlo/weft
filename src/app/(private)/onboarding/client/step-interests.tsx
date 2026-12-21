"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { Heart, Search, Sparkles } from "lucide-react";

import { GET_FASHION_INTERESTS } from "@/lib/graphql/queries/designer";
import type { FashionInterestsData } from "@/types/graphql";
import { useClientOnboardingStore } from "@/lib/stores/client-onboarding";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const GENDER_OPTIONS = [
  { value: "women", label: "Women's fashion" },
  { value: "men", label: "Men's fashion" },
  { value: "both", label: "Both" },
  { value: "children", label: "Children's fashion" },
];

export const CHIP = cn(
  "text-p1 inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 font-medium transition-colors",
  "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
);
export const CHIP_ON = "bg-foreground text-background shadow-(--shadow-1)";
export const CHIP_OFF =
  "border-border bg-card hover:border-foreground/30 border";

const CATEGORY_LABELS: Record<string, string> = {
  style: "Style",
  occasion: "Occasion",
  culture: "Cultural",
  fabric: "Fabric & material",
  other: "Other",
};

export function StepInterests() {
  const { fashionInterests, genderPreference, setField } =
    useClientOnboardingStore();
  const [search, setSearch] = useState("");

  const { data, loading } = useQuery<FashionInterestsData>(
    GET_FASHION_INTERESTS,
    { fetchPolicy: "cache-first" }
  );

  const interests = data?.fashionInterests ?? [];
  const filtered = search
    ? interests.filter((i) =>
        i.name.toLowerCase().includes(search.toLowerCase())
      )
    : interests;

  const grouped = filtered.reduce<Record<string, typeof filtered>>(
    (acc, item) => {
      const cat = item.category ?? "other";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    },
    {}
  );

  const toggleInterest = (name: string) => {
    const current = [...fashionInterests];
    const idx = current.indexOf(name);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(name);
    }
    setField("fashionInterests", current);
  };

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <Heart className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-h4 font-semibold tracking-tight">
            What styles speak to you?
          </h2>
          <p className="text-muted-foreground text-p1 mt-1">
            Optional. We use these to recommend designers and tailors who match
            your taste.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <p id="shop-for-label" className="text-p1 font-medium">
          I shop for
        </p>
        <div
          role="group"
          aria-labelledby="shop-for-label"
          className="flex flex-wrap gap-2"
        >
          {GENDER_OPTIONS.map((opt) => {
            const isActive = genderPreference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setField("genderPreference", isActive ? "" : opt.value)
                }
                className={cn(CHIP, isActive ? CHIP_ON : CHIP_OFF)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p id="interests-label" className="text-p1 font-medium">
            Fashion interests
          </p>
          {fashionInterests.length > 0 && (
            <p className="text-copper text-p2 font-semibold tracking-[0.16em] uppercase">
              {fashionInterests.length} selected
            </p>
          )}
        </div>

        <div className="relative">
          <Search
            className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Ankara, kente, suits, evening wear..."
            aria-label="Search fashion interests"
            className="h-11 pl-9"
          />
        </div>

        {loading ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-24 rounded-full" />
            ))}
          </div>
        ) : (
          <div
            role="group"
            aria-labelledby="interests-label"
            className="space-y-5"
          >
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                <p className="text-muted-foreground text-p2 mb-2 flex items-center gap-1.5 font-semibold tracking-[0.16em] uppercase">
                  <Sparkles className="text-copper size-3" aria-hidden />
                  {CATEGORY_LABELS[category] ?? category}
                </p>
                <div className="flex flex-wrap gap-2">
                  {items.map((interest) => {
                    const selected = fashionInterests.includes(interest.name);
                    return (
                      <button
                        key={interest.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleInterest(interest.name)}
                        className={cn(CHIP, selected ? CHIP_ON : CHIP_OFF)}
                      >
                        {interest.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
