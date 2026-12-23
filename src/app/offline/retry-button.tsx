"use client";

import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Reloads the exact URL the visitor was on when the connection dropped. */
export function RetryButton() {
  return (
    <Button
      type="button"
      size="lg"
      className="w-full gap-2"
      onClick={() => window.location.reload()}
    >
      <RotateCw className="h-4 w-4" aria-hidden />
      Try again
    </Button>
  );
}
