"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CountryPhoneInput } from "@/components/shared/country-phone-input";
import {
  CONFIRM_CONTACT_CHANGE,
  REQUEST_CONTACT_CHANGE,
} from "@/lib/graphql/mutations/profile";
import { extractErrorMessage } from "@/lib/graphql/error-code";

export type ContactChannel = "PHONE" | "EMAIL";

export interface VerifiedContact {
  phone: string | null;
  email: string | null;
  phoneVerifiedAt: string | null;
  emailVerifiedAt: string | null;
}

interface Props {
  channel: ContactChannel;
  /** The contact currently on the account, if any. */
  current: string | null;
  label: React.ReactNode;
  hint?: string;
  onVerified: (contact: VerifiedContact) => void;
}

/**
 * Adds or changes a phone or email. The new value is saved only after the
 * user enters the code sent to it, so nobody can attach someone else's
 * number or address to their account.
 */
export function VerifiedContactField({
  channel,
  current,
  label,
  hint,
  onVerified,
}: Props) {
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [requestChange, { loading: sending }] = useMutation(
    REQUEST_CONTACT_CHANGE
  );
  const [confirmChange, { loading: confirming }] = useMutation(
    CONFIRM_CONTACT_CHANGE
  );
  const inputId = channel === "PHONE" ? "verify-phone" : "verify-email";

  const sendCode = async () => {
    try {
      const { data } = await requestChange({
        variables: { channel, value: value.trim() },
      });
      const result = (
        data as
          | { requestContactChange?: { success: boolean; message: string } }
          | undefined
      )?.requestContactChange;
      if (!result?.success) {
        toast.error(result?.message ?? "We couldn't send a code. Try again.");
        return;
      }
      setCodeSentTo(value.trim());
      setCode("");
      toast.success(result.message);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const verify = async () => {
    if (!codeSentTo) return;
    try {
      const { data } = await confirmChange({
        variables: { channel, value: codeSentTo, code: code.trim() },
      });
      const contact = (
        data as { confirmContactChange?: VerifiedContact } | undefined
      )?.confirmContactChange;
      if (contact) {
        onVerified(contact);
        setCodeSentTo(null);
        setValue("");
        toast.success(
          channel === "PHONE" ? "Phone number verified." : "Email verified."
        );
      }
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId} className="text-sm">
        {label}
      </Label>
      {current && (
        <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <CheckCircle2 className="text-copper h-4 w-4" aria-hidden />
          {current}
        </p>
      )}
      {codeSentTo === null ? (
        <div className="flex gap-2">
          <div className="flex-1">
            {channel === "PHONE" ? (
              <CountryPhoneInput
                id={inputId}
                value={value}
                onChange={setValue}
              />
            ) : (
              <Input
                id={inputId}
                type="email"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11"
              />
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={sendCode}
            disabled={sending || value.trim() === ""}
          >
            {sending ? "Sending..." : current ? "Change" : "Send code"}
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor={`${inputId}-code`} className="text-sm">
            Enter the code sent to {codeSentTo}
          </Label>
          <div className="flex gap-2">
            <Input
              id={`${inputId}-code`}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-11 flex-1"
            />
            <Button
              type="button"
              className="h-11"
              onClick={verify}
              disabled={confirming || code.trim() === ""}
            >
              {confirming ? "Verifying..." : "Verify"}
            </Button>
          </div>
          <button
            type="button"
            className="text-muted-foreground text-xs underline"
            onClick={() => setCodeSentTo(null)}
          >
            Use a different {channel === "PHONE" ? "number" : "email"}
          </button>
        </div>
      )}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}
