"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import { AnthropicConsentDialog } from "@/components/measurements/anthropic-consent-dialog";
import { GRANT_AI_PHOTO_CONSENT } from "@/lib/graphql/mutations/ai-measurement";
import { extractErrorMessage } from "@/lib/graphql/error-code";

/**
 * Outcome of the consent prompt shown before every AI scan:
 * - a string: the consent id to send with the scan (photo may go to the AI measurer);
 * - null: the user said no, so the scan runs on Nidlo's own measurer only;
 * - undefined: the user closed the prompt, so no scan should start.
 */
export type AiPhotoConsentOutcome = string | null | undefined;

export function useAiPhotoConsent() {
  const [open, setOpen] = useState(false);
  const resolverRef = useRef<((outcome: AiPhotoConsentOutcome) => void) | null>(
    null
  );
  const [grantConsent, { loading }] = useMutation(GRANT_AI_PHOTO_CONSENT);

  const settle = (outcome: AiPhotoConsentOutcome) => {
    resolverRef.current?.(outcome);
    resolverRef.current = null;
    setOpen(false);
  };

  const askConsent = useCallback(
    () =>
      new Promise<AiPhotoConsentOutcome>((resolve) => {
        resolverRef.current = resolve;
        setOpen(true);
      }),
    []
  );

  const onAccept = async () => {
    try {
      const { data } = await grantConsent();
      const id = (data as { grantAiPhotoConsent?: { id: string } } | undefined)
        ?.grantAiPhotoConsent?.id;
      settle(id ?? undefined);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const consentDialog = (
    <AnthropicConsentDialog
      open={open}
      saving={loading}
      onOpenChange={(next) => {
        // Closing without choosing cancels the scan.
        if (!next && resolverRef.current) settle(undefined);
      }}
      onAccept={onAccept}
      onDecline={() => settle(null)}
    />
  );

  return { askConsent, consentDialog };
}
