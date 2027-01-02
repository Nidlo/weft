"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@apollo/client/react";
import { Download } from "lucide-react";
import { toast } from "sonner";

import { extractErrorMessage } from "@/lib/graphql/error-code";
import { REQUEST_DATA_EXPORT } from "@/lib/graphql/mutations/auth";
import type { RequestDataExportData } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

/** Asks for a copy of the user's data, sent as an emailed link. */
export function DataExportCard({ email }: { email: string | null }) {
  const [requested, setRequested] = useState(false);
  const [requestExport, { loading }] =
    useMutation<RequestDataExportData>(REQUEST_DATA_EXPORT);

  async function handleRequest() {
    try {
      await requestExport();
      setRequested(true);
    } catch (error) {
      toast.error(
        extractErrorMessage(error, "Could not ask for your data. Try again.")
      );
    }
  }

  return (
    <GlassCard
      variant="solid"
      id="export-data"
      className="scroll-mt-24 space-y-4 p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div className="bg-copper/10 ring-copper/20 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1">
          <Download className="text-copper h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-display text-h4 font-semibold tracking-tight">
            Export my data
          </h2>
          <p className="text-muted-foreground text-p1 mt-1">
            Get a zip file with your profile, orders, payments, sent messages,
            measurements and documents. We email you a link that works once and
            expires after 24 hours.
          </p>
        </div>
      </div>

      <div role="status">
        {requested && (
          <p className="text-p1">
            Your link is on its way to{" "}
            <span className="font-medium break-all">{email}</span>. It usually
            takes a few minutes, and never more than 24 hours.
          </p>
        )}
      </div>

      {email ? (
        !requested && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleRequest}
            disabled={loading}
          >
            {loading ? "Sending..." : "Email me a link"}
          </Button>
        )
      ) : (
        <p className="text-p1">
          <Link
            href="/profile/edit"
            className="text-copper font-medium underline-offset-2 hover:underline"
          >
            Add an email address
          </Link>{" "}
          to your profile first, so we can send you the link.
        </p>
      )}
    </GlassCard>
  );
}
