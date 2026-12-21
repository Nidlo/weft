"use client";

import { useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { CircleCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CountryPhoneInput } from "@/components/shared/country-phone-input";
import {
  CONFIRM_CONTACT_CHANGE,
  REQUEST_CONTACT_CHANGE,
} from "@/lib/graphql/mutations/profile";
import { serverErrorMessage } from "@/lib/graphql/error-code";

export type ContactChannel = "PHONE" | "EMAIL";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEND_FAILED = "Couldn't send a code. Try again.";
const VERIFY_FAILED = "Couldn't verify the code. Try again.";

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
  const [sendError, setSendError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const valueRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [requestChange, { loading: sending }] = useMutation(
    REQUEST_CONTACT_CHANGE
  );
  const [confirmChange, { loading: confirming }] = useMutation(
    CONFIRM_CONTACT_CHANGE
  );
  const inputId = channel === "PHONE" ? "verify-phone" : "verify-email";
  const sendErrorId = `${inputId}-error`;
  const codeId = `${inputId}-code`;
  const codeErrorId = `${codeId}-error`;

  const failSend = (message: string) => {
    setSendError(message);
    valueRef.current?.focus();
  };

  const sendCode = async () => {
    const trimmed = value.trim();
    if (channel === "EMAIL" && !EMAIL_PATTERN.test(trimmed)) {
      failSend("Enter a valid email");
      return;
    }
    try {
      const { data } = await requestChange({
        variables: { channel, value: trimmed },
      });
      const result = (
        data as
          | { requestContactChange?: { success: boolean; message: string } }
          | undefined
      )?.requestContactChange;
      if (!result?.success) {
        failSend(result?.message || SEND_FAILED);
        return;
      }
      setCodeSentTo(trimmed);
      setCode("");
      setCodeError(null);
      toast.success(result.message);
    } catch (error) {
      failSend(serverErrorMessage(error, SEND_FAILED));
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
      setCodeError(serverErrorMessage(error, VERIFY_FAILED));
      codeRef.current?.focus();
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId} className="text-p1">
        {label}
      </Label>
      {current && (
        <p className="text-muted-foreground text-p1 flex items-center gap-1.5">
          <CircleCheck className="text-status-success size-4" aria-hidden />
          {current}
          <span className="sr-only">Verified</span>
        </p>
      )}
      {codeSentTo === null ? (
        <>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              {channel === "PHONE" ? (
                <CountryPhoneInput
                  id={inputId}
                  value={value}
                  onChange={(next) => {
                    setValue(next);
                    setSendError(null);
                  }}
                />
              ) : (
                <Input
                  ref={valueRef}
                  id={inputId}
                  type="email"
                  inputMode="email"
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setSendError(null);
                  }}
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={sendError ? true : undefined}
                  aria-describedby={sendError ? sendErrorId : undefined}
                  className="text-p3 md:text-p3 h-11"
                />
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={sendCode}
              disabled={value.trim() === ""}
              loading={sending}
              loadingLabel="Sending..."
            >
              {current ? "Change" : "Send code"}
            </Button>
          </div>
          {sendError && (
            <p id={sendErrorId} className="text-p2 text-destructive">
              {sendError}
            </p>
          )}
        </>
      ) : (
        <div className="space-y-2">
          <Label htmlFor={codeId} className="text-p1">
            Enter the code sent to {codeSentTo}
          </Label>
          <div className="flex gap-2">
            <Input
              ref={codeRef}
              id={codeId}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setCodeError(null);
              }}
              aria-invalid={codeError ? true : undefined}
              aria-describedby={codeError ? codeErrorId : undefined}
              className="text-p3 md:text-p3 h-11 flex-1 tabular-nums"
            />
            <Button
              type="button"
              className="h-11"
              onClick={verify}
              disabled={code.trim() === ""}
              loading={confirming}
              loadingLabel="Verifying..."
            >
              Verify
            </Button>
          </div>
          {codeError && (
            <p id={codeErrorId} className="text-p2 text-destructive">
              {codeError}
            </p>
          )}
          <Button
            type="button"
            variant="link"
            className="text-p2 text-muted-foreground h-auto min-h-11 px-0"
            onClick={() => {
              setCodeSentTo(null);
              setCodeError(null);
            }}
          >
            Use a different {channel === "PHONE" ? "number" : "email"}
          </Button>
        </div>
      )}
      {hint && <p className="text-muted-foreground text-p2">{hint}</p>}
    </div>
  );
}
