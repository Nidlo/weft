"use client";

import { Suspense, useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { ArrowLeft, Clock } from "lucide-react";
import { toast } from "sonner";

import {
  DECLINE_RESTORE,
  REQUEST_EMAIL_OTP,
  REQUEST_OTP,
  RESTORE_ACCOUNT,
  VERIFY_EMAIL_OTP,
  VERIFY_OTP,
} from "@/lib/graphql/mutations/auth";
import type {
  GqlPendingRestore,
  RestoreAccountData,
  VerifyOtpData,
  VerifyEmailOtpData,
  RequestOtpData,
  RequestEmailOtpData,
} from "@/types/graphql";
import { buildClaimedToast } from "@/lib/utils/claimed-toast";
import { useAuthStore } from "@/lib/stores/auth";
import { useGuestGuard } from "@/lib/hooks/use-guest-guard";
import { useTourStore } from "@/lib/tour/use-tour";
import { filterTourProgress } from "@/lib/tour/filter-progress";
import { maskEmail } from "@/lib/utils/email";
import { maskPhone } from "@/lib/utils/phone";
import { safeNext } from "@/lib/utils/safe-next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-card";
import { StitchLoader } from "@/components/ui/stitch-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { meToAuthUser, refreshAuthUser } from "@/lib/auth/auth-user";
import {
  extractErrorMessage,
  serverErrorMessage,
} from "@/lib/graphql/error-code";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;
const CODE_MISMATCH = "That code didn't match";
const CHECK_FAILED = "Couldn't check your code. Try again.";
const RESEND_FAILED = "Couldn't send a new code. Try again.";
const RESTORE_FAILED = "Couldn't restore your account. Try again.";

function OtpSkeleton() {
  return (
    <GlassCard variant="solid" className="p-6 sm:p-8">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 h-5 w-64" />
      <div className="mt-7 flex justify-center gap-1.5 sm:gap-3">
        {Array(OTP_LENGTH)
          .fill(0)
          .map((_, i) => (
            <Skeleton
              key={i}
              className="h-13 max-w-14 min-w-0 flex-1 rounded-lg"
            />
          ))}
      </div>
    </GlassCard>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<OtpSkeleton />}>
      <VerifyOtpContent />
    </Suspense>
  );
}

// Phone/email is handed off from /auth/phone or /auth/email via
// sessionStorage, never the URL, so it doesn't end up in browser
// history, access logs, or Referer headers. The channel marker tells
// us which mutation to dispatch and what copy to render.
type AuthChannel = "phone" | "email";

interface PendingHandle {
  channel: AuthChannel;
  value: string;
}

function readPendingHandle(): PendingHandle {
  if (typeof window === "undefined") return { channel: "phone", value: "" };

  const channel =
    sessionStorage.getItem("nidlo:auth:pendingChannel") === "email"
      ? "email"
      : "phone";

  const value =
    channel === "email"
      ? (sessionStorage.getItem("nidlo:auth:pendingEmail") ?? "")
      : (sessionStorage.getItem("nidlo:auth:pendingPhone") ?? "");

  return { channel, value };
}

function VerifyOtpContent() {
  const { isGuest, isLoading: guestLoading } = useGuestGuard();
  const router = useRouter();
  const [{ channel, value: handle }] =
    useState<PendingHandle>(readPendingHandle);
  const setUser = useAuthStore((s) => s.setUser);

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const [codeError, setCodeError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  // Two layered defenses against double-submitting the same OTP:
  //   1. `submitting`: a synchronous in-flight flag. useMutation's
  //      `verifying` state flips a tick AFTER the mutation fires,
  //      long enough for a second auto-submit (fast paste + onChange
  //      duplication, focus-fire-after-blur, React 19 transition
  //      reschedule, etc.) to slip through.
  //   2. `lastSubmittedCode` + `lastSubmittedAt`: once the in-flight
  //      flag resets (after a thrown error), the user could re-submit
  //      the IDENTICAL stale code (same paste, same closure, no
  //      change in state). The code+timestamp dedupe blocks any
  //      same-code resubmit within 5s. Different codes (the wrong to
  //      right retry path) sail through untouched.
  // Together these guarantee: at most one verifyOtp call per unique
  // code within the rapid-fire window. Crucial because every double
  // call inflates the failed-attempts counter and risks tripping
  // lockout, after which the otpKey is dropped and the next real
  // attempt returns "Verification code expired".
  const submitting = useRef(false);
  const lastSubmittedCode = useRef<string | null>(null);
  const lastSubmittedAt = useRef(0);
  const DEDUPE_WINDOW_MS = 5000;

  const [verifyOtp, { loading: verifyingPhone }] = useMutation(VERIFY_OTP);
  const [verifyEmailOtp, { loading: verifyingEmail }] =
    useMutation(VERIFY_EMAIL_OTP);
  const [requestOtp, { loading: resendingPhone }] = useMutation(REQUEST_OTP);
  const [requestEmailOtp, { loading: resendingEmail }] =
    useMutation(REQUEST_EMAIL_OTP);
  const [restoreAccount, { loading: restoring }] = useMutation(RESTORE_ACCOUNT);
  const [declineRestore, { loading: declining }] = useMutation(DECLINE_RESTORE);
  const verifying = verifyingPhone || verifyingEmail;
  const resending = resendingPhone || resendingEmail;

  // Set after verifyOtp returns pendingRestore. The modal renders off this
  // state and gates the restore / decline mutations on it.
  const [pendingRestore, setPendingRestore] =
    useState<GqlPendingRestore | null>(null);

  useEffect(() => {
    // Wait one tick for the handle-from-sessionStorage effect to run
    // before bouncing. Otherwise direct page loads always redirect
    // even when the value is present. Channel determines which
    // entry-point page to bounce back to.
    if (typeof window === "undefined") return;
    if (!handle) {
      router.replace(channel === "email" ? "/auth/email" : "/auth/phone");
    }
  }, [router, channel, handle]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // The boxes are disabled while the check runs, so focus can only
  // return to the first box once it has finished.
  useEffect(() => {
    if (codeError && !verifying) inputRefs.current[0]?.focus();
  }, [codeError, verifying]);

  const handleVerify = useCallback(
    async (code: string) => {
      if (submitting.current) return;
      if (
        lastSubmittedCode.current === code &&
        Date.now() - lastSubmittedAt.current < DEDUPE_WINDOW_MS
      ) {
        return;
      }
      submitting.current = true;
      lastSubmittedCode.current = code;
      lastSubmittedAt.current = Date.now();
      let navigated = false;
      try {
        // Dispatch the right verify mutation for the channel the user
        // entered through. Both backend mutations return the same
        // AuthPayload shape so the downstream handling is identical;
        // only the input variable name + the response field differ.
        const payload =
          channel === "email"
            ? await verifyEmailOtp({ variables: { email: handle, code } }).then(
                (r) =>
                  (r.data as VerifyEmailOtpData | undefined)?.verifyEmailOtp
              )
            : await verifyOtp({ variables: { phone: handle, code } }).then(
                (r) => (r.data as VerifyOtpData | undefined)?.verifyOtp
              );

        if (payload) {
          const result = { verifyOtp: payload } as VerifyOtpData;
          // Phone belongs to a soft-deleted account inside its recovery
          // window. The backend has NOT signed us in; surface the restore
          // prompt instead. submitting stays true so the auto-dispatch
          // doesn't refire while the modal is open. declineRestore resets it.
          if (result.verifyOtp.pendingRestore) {
            setPendingRestore(result.verifyOtp.pendingRestore);
            return;
          }

          const { user, isNew } = result.verifyOtp;
          setUser(meToAuthUser(user));
          void refreshAuthUser().catch(() => undefined);
          // Sync tour progress now instead of waiting for the next cold
          // load's Me probe. Without this a returning user on a fresh
          // device replays tours they already finished elsewhere, since
          // AuthProvider only hydrates progress when a session was
          // already persisted at boot.
          useTourStore
            .getState()
            .hydrate(filterTourProgress(user.tourProgress));

          toast.success(
            channel === "email" ? "Email verified!" : "Phone verified!"
          );
          // If a designer parked orders/measurements against this handle
          // before signup, AuthService claimed them in the same DB
          // transaction as user creation. Surface the counts so the
          // user knows where the records came from.
          const claimedCopy = buildClaimedToast(
            result.verifyOtp.claimedOrdersCount,
            result.verifyOtp.claimedMeasurementsCount
          );
          if (claimedCopy) {
            toast.success(claimedCopy);
          }
          // Clear BOTH channel handoffs + the channel marker so a
          // future cold load doesn't think there's a pending session.
          sessionStorage.removeItem("nidlo:auth:pendingPhone");
          sessionStorage.removeItem("nidlo:auth:pendingEmail");
          sessionStorage.removeItem("nidlo:auth:pendingChannel");
          // Honour the deep-link target captured on /auth/phone via
          // ?next=, so an SMS / email / push click lands on the
          // intended page after login. Already-onboarded users go
          // straight to the deep-link; non-onboarded users finish
          // onboarding first (the captured next survives in
          // sessionStorage and is picked up later if the role flow
          // forwards it, handled by the role page or simply cleared).
          const rawNext = sessionStorage.getItem("nidlo:auth:next");
          if (rawNext) {
            sessionStorage.removeItem("nidlo:auth:next");
          }
          navigated = true;

          if (result.verifyOtp.requiresEmail) {
            // Keep the deep-link target for after the email is added.
            if (rawNext) {
              sessionStorage.setItem("nidlo:auth:next", rawNext);
            }
            router.push("/auth/add-email");
          } else if (isNew || !user.isOnboarded) {
            router.push("/auth/role");
          } else {
            router.push(safeNext(rawNext));
          }
        }
      } catch (error) {
        setCodeError(
          CombinedGraphQLErrors.is(error)
            ? extractErrorMessage(error, CODE_MISMATCH)
            : CHECK_FAILED
        );
        setDigits(Array(OTP_LENGTH).fill(""));
        // Deliberately do NOT reset `lastSubmittedCode` here. The catch
        // block runs from an error response, but the auto-submit-on-6-
        // digits handler can still re-fire moments later with the same
        // stale code from a captured closure. Keeping the dedupe armed
        // for 5s blocks that. The user's real retry path is to type a
        // *different* code (the correct one), which sails through.
      } finally {
        // Reset unless we successfully navigated. Keeping it true past
        // navigation is harmless (component unmounts) and prevents a
        // double-fire if router.push hasn't unmounted us yet.
        if (!navigated) {
          submitting.current = false;
        }
      }
    },
    [handle, channel, verifyOtp, verifyEmailOtp, setUser, router]
  );

  const handleConfirmRestore = useCallback(async () => {
    try {
      const { data } = await restoreAccount();
      const result = data as RestoreAccountData | undefined;
      if (!result?.restoreAccount) {
        toast.error(RESTORE_FAILED);
        return;
      }
      const { user } = result.restoreAccount;
      setUser(meToAuthUser(user));
      void refreshAuthUser().catch(() => undefined);
      toast.success("Welcome back. Your account has been restored.");
      const claimedCopy = buildClaimedToast(
        result.restoreAccount.claimedOrdersCount,
        result.restoreAccount.claimedMeasurementsCount
      );
      if (claimedCopy) toast.success(claimedCopy);

      sessionStorage.removeItem("nidlo:auth:pendingPhone");
      sessionStorage.removeItem("nidlo:auth:pendingEmail");
      sessionStorage.removeItem("nidlo:auth:pendingChannel");
      const rawNext = sessionStorage.getItem("nidlo:auth:next");
      if (rawNext) sessionStorage.removeItem("nidlo:auth:next");

      setPendingRestore(null);
      if (!user.isOnboarded) {
        router.push("/auth/role");
      } else {
        router.push(safeNext(rawNext));
      }
    } catch (error) {
      toast.error(serverErrorMessage(error, RESTORE_FAILED));
    }
  }, [restoreAccount, setUser, router]);

  const handleDeclineRestore = useCallback(async () => {
    try {
      await declineRestore();
    } catch {
      // Server-side marker clear is best-effort; we still let the user
      // dismiss locally.
    }
    setPendingRestore(null);
    setDigits(Array(OTP_LENGTH).fill(""));
    submitting.current = false;
    lastSubmittedCode.current = null;
    inputRefs.current[0]?.focus();
    toast.message(
      "Got it. Your account stays in its 30-day recovery window. Sign in again any time before then to restore it."
    );
    router.replace(channel === "email" ? "/auth/email" : "/auth/phone");
  }, [declineRestore, router, channel]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    setCodeError(null);

    const newDigits = [...digits];

    if (value.length > 1) {
      const pasted = value.slice(0, OTP_LENGTH - index).split("");
      pasted.forEach((d, i) => {
        newDigits[index + i] = d;
      });
      setDigits(newDigits);

      const nextIndex = Math.min(index + pasted.length, OTP_LENGTH - 1);
      inputRefs.current[nextIndex]?.focus();

      const code = newDigits.join("");
      if (code.length === OTP_LENGTH) {
        handleVerify(code);
      }
      return;
    }

    newDigits[index] = value;
    setDigits(newDigits);

    if (value && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    const code = newDigits.join("");
    if (code.length === OTP_LENGTH && !newDigits.includes("")) {
      handleVerify(code);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    try {
      if (channel === "email") {
        const { data } = await requestEmailOtp({
          variables: { email: handle },
        });
        const result = data as RequestEmailOtpData | undefined;
        if (result?.requestEmailOtp.success) {
          toast.success("New code sent!");
          setCooldown(RESEND_COOLDOWN);
          setDigits(Array(OTP_LENGTH).fill(""));
          inputRefs.current[0]?.focus();
        } else {
          toast.error(result?.requestEmailOtp.message || RESEND_FAILED);
        }
      } else {
        const { data } = await requestOtp({ variables: { phone: handle } });
        const result = data as RequestOtpData | undefined;
        if (result?.requestOtp.success) {
          toast.success("New code sent!");
          setCooldown(RESEND_COOLDOWN);
          setDigits(Array(OTP_LENGTH).fill(""));
          inputRefs.current[0]?.focus();
        } else {
          toast.error(result?.requestOtp.message || RESEND_FAILED);
        }
      }
    } catch (error) {
      toast.error(serverErrorMessage(error, RESEND_FAILED));
    }
  };

  // Mask the handle for display: phones get the existing tail-digit
  // mask; emails get the local-part trimmed to first char + ellipsis so
  // we never render a full address to a shoulder-surfer.
  const maskedHandle =
    channel === "email" ? maskEmail(handle) : maskPhone(handle);

  if (guestLoading || !isGuest) {
    return <OtpSkeleton />;
  }

  return (
    <GlassCard variant="solid" className="p-6 sm:p-8">
      <header className="mb-7">
        <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
          {channel === "email" ? "Check your email." : "Check your phone."}
        </h1>
        <p className="text-muted-foreground text-p1 mt-1.5">
          We sent a 6-digit code to{" "}
          <span className="text-foreground font-medium tabular-nums">
            {maskedHandle}
          </span>
        </p>
      </header>

      <div
        role="group"
        aria-label="One-time code"
        className="flex justify-center gap-1.5 sm:gap-3"
      >
        {/* CSS transform-only entrance (no opacity, no motion/react) so an
            OTP box can't be an opacity:0 LCP candidate (PERF-01). */}
        {digits.map((digit, index) => (
          <div key={index} className="anim-slide-up max-w-14 min-w-0 flex-1">
            <input
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={6}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className={cn(
                "bg-background text-foreground text-h3 h-13 w-full rounded-lg border text-center font-mono tabular-nums transition-colors outline-none",
                "focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-2",
                codeError
                  ? "border-destructive"
                  : digit
                    ? "border-foreground/40"
                    : "border-input"
              )}
              autoFocus={index === 0}
              disabled={verifying}
              aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
              aria-invalid={codeError ? true : undefined}
              aria-describedby={codeError ? "otp-error" : undefined}
            />
          </div>
        ))}
      </div>

      {codeError && (
        <p
          id="otp-error"
          role="alert"
          className="text-p2 text-destructive mt-3 text-center"
        >
          {codeError}
        </p>
      )}

      {verifying && (
        <div className="mt-6 flex justify-center">
          <StitchLoader label="Verifying..." size={20} />
        </div>
      )}

      <div className="mt-6 text-center">
        <Button
          variant="link"
          className="text-p1 min-h-11 tabular-nums"
          onClick={handleResend}
          disabled={cooldown > 0}
          loading={resending}
          loadingLabel="Sending..."
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </Button>
      </div>

      <Button
        variant="ghost"
        className="text-muted-foreground text-p1 mt-2 min-h-11 w-full"
        onClick={() => router.back()}
      >
        <ArrowLeft aria-hidden />
        {channel === "email"
          ? "Use a different email"
          : "Use a different number"}
      </Button>

      <Dialog
        open={pendingRestore !== null}
        onOpenChange={(open) => {
          if (!open && !restoring) handleDeclineRestore();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <div className="bg-copper/15 text-copper ring-copper/30 mb-3 inline-flex size-10 items-center justify-center rounded-xl ring-1">
              <Clock className="h-5 w-5" aria-hidden />
            </div>
            <DialogTitle className="text-display text-h3 font-semibold tracking-tight">
              Restore your Nidlo account?
            </DialogTitle>
            <DialogDescription className="text-p1 leading-relaxed">
              You deactivated this account, but we have been keeping it for you.
              There{" "}
              {pendingRestore?.daysRemaining === 1
                ? "is 1 day"
                : `are ${pendingRestore?.daysRemaining ?? 0} days`}{" "}
              left to restore everything. Your profile, order history, saved
              measurements and messages all come back as they were.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="ghost"
              size="lg"
              onClick={handleDeclineRestore}
              disabled={restoring}
              loading={declining}
              loadingLabel="One moment..."
            >
              Not now
            </Button>
            <Button
              size="lg"
              onClick={handleConfirmRestore}
              loading={restoring}
              loadingLabel="Restoring..."
              disabled={declining}
            >
              Restore my account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GlassCard>
  );
}
