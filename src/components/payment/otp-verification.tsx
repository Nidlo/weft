"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { ShieldCheck, Clock } from "lucide-react";

interface OtpVerificationProps {
  phone?: string;
  onSubmit: (otp: string) => void;
  onResend?: () => void;
  loading: boolean;
  resending?: boolean;
  attemptsRemaining?: number;
  /** OTP validity window in seconds. Defaults to 5 minutes. */
  expiresInSeconds?: number;
  error?: string | null;
}

function formatTime(seconds: number): string {
  const mm = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const ss = (seconds % 60).toString().padStart(2, "0");
  return `${mm}:${ss}`;
}

export function OtpVerification({
  phone,
  onSubmit,
  onResend,
  loading,
  resending,
  attemptsRemaining,
  expiresInSeconds = 300,
  error,
}: OtpVerificationProps) {
  const [otp, setOtp] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(expiresInSeconds);
  // Track the start time so the timer survives re-renders without resetting.
  // Init lazily inside an effect - `Date.now()` during render is impure and
  // trips React 19's purity rule.
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
    const id = setInterval(() => {
      if (startedAtRef.current === null) return;
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const remaining = Math.max(0, expiresInSeconds - elapsed);
      setSecondsLeft(remaining);
      if (remaining === 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [expiresInSeconds]);

  const expired = secondsLeft === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length >= 4 && !expired) {
      onSubmit(otp);
    }
  };

  const handleResend = () => {
    if (!onResend || resending) return;
    setOtp("");
    startedAtRef.current = Date.now();
    setSecondsLeft(expiresInSeconds);
    onResend();
  };

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="bg-status-info-soft mx-auto mb-2 flex size-16 items-center justify-center rounded-full">
          <ShieldCheck className="text-status-info size-8" aria-hidden />
        </div>
        <CardTitle className="text-display text-h3 font-semibold tracking-tight">
          Verify Your Number
        </CardTitle>
        <p className="text-muted-foreground text-p1">
          An OTP code has been sent to{" "}
          {phone ? <strong>{phone}</strong> : "your phone"}. Enter it below to
          proceed with payment.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field htmlFor="otp" label="OTP Code" required>
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              autoFocus
              disabled={expired}
              className="text-h3 placeholder:text-p1 h-13 text-center font-semibold tracking-[0.4em] tabular-nums placeholder:tracking-normal"
            />
          </Field>

          <div className="text-p2 flex items-center justify-between">
            <span
              className={
                expired
                  ? "text-destructive flex items-center gap-1"
                  : "text-muted-foreground flex items-center gap-1"
              }
            >
              <Clock className="size-3" aria-hidden />
              {expired
                ? "Session expired"
                : `Expires in ${formatTime(secondsLeft)}`}
            </span>
            {typeof attemptsRemaining === "number" && attemptsRemaining > 0 && (
              <span className="text-muted-foreground">
                {attemptsRemaining}{" "}
                {attemptsRemaining === 1 ? "attempt" : "attempts"} left
              </span>
            )}
          </div>

          {error && (
            <p className="text-destructive text-p1" role="alert">
              {error}
            </p>
          )}

          {expired ? (
            onResend ? (
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={handleResend}
                loading={resending}
                loadingLabel="Sending new code..."
              >
                Send a new code
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                disabled
              >
                Code expired - restart the payment
              </Button>
            )
          ) : (
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={otp.length < 4}
              loading={loading}
              loadingLabel="Verifying..."
            >
              Verify &amp; Pay
            </Button>
          )}

          {!expired && onResend && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleResend}
              disabled={resending || secondsLeft > expiresInSeconds - 30}
              className="text-muted-foreground text-p1 min-h-11 w-full tabular-nums"
            >
              {resending
                ? "Sending..."
                : secondsLeft > expiresInSeconds - 30
                  ? `Resend available in ${30 - (expiresInSeconds - secondsLeft)}s`
                  : "Didn't get the code? Resend"}
            </Button>
          )}

          <p className="text-muted-foreground text-p2 text-center">
            This is a one-time verification for first-time payments.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
