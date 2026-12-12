"use client";

import { User } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VerifiedContactField } from "@/components/shared/verified-contact-field";
import { useClientOnboardingStore } from "@/lib/stores/client-onboarding";
import { useAuthStore } from "@/lib/stores/auth";

export function StepBasicInfo() {
  const { firstName, lastName, setField } = useClientOnboardingStore();
  // Which handle did the user sign in with? If they came in via email
  // OTP their auth-store user has an email but no phone, and vice
  // versa. We render the OTHER handle as optional so the form never
  // asks them to re-type what they just used to sign in.
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const signedInWithEmail = !!user?.email && !user?.phone;

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-xl">
          <User className="h-4 w-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-lg font-semibold tracking-tight">
            Tell us about yourself.
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Your name personalizes communication with designers - both of you
            see real names on the order.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label
            htmlFor="firstName"
            className="flex items-center gap-1 text-sm"
          >
            First name{" "}
            <span className="text-copper" aria-label="required">
              *
            </span>
          </Label>
          <Input
            id="firstName"
            value={firstName}
            onChange={(e) => setField("firstName", e.target.value)}
            placeholder="Ama"
            className="h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName" className="flex items-center gap-1 text-sm">
            Last name{" "}
            <span className="text-copper" aria-label="required">
              *
            </span>
          </Label>
          <Input
            id="lastName"
            value={lastName}
            onChange={(e) => setField("lastName", e.target.value)}
            placeholder="Mensah"
            className="h-11"
          />
        </div>
      </div>

      {signedInWithEmail ? (
        <VerifiedContactField
          channel="PHONE"
          current={user?.phone ?? null}
          label={
            <>
              Phone <span className="text-muted-foreground">(optional)</span>
            </>
          }
          hint="Used for SMS order updates. We'll text you a code to confirm it. You can add this later."
          onVerified={(contact) =>
            user && setUser({ ...user, phone: contact.phone ?? user.phone })
          }
        />
      ) : (
        <VerifiedContactField
          channel="EMAIL"
          current={user?.email ?? null}
          label={
            <>
              Email <span className="text-muted-foreground">(optional)</span>
            </>
          }
          hint="For receipts and notifications. We'll email you a code to confirm it. You can add this later."
          onVerified={(contact) =>
            user && setUser({ ...user, email: contact.email })
          }
        />
      )}
    </div>
  );
}
