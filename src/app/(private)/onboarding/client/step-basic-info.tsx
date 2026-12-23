"use client";

import { useState } from "react";
import { User } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { VerifiedContactField } from "@/components/shared/verified-contact-field";
import { useClientOnboardingStore } from "@/lib/stores/client-onboarding";
import { useAuthStore } from "@/lib/stores/auth";
import { nameError } from "../step-basic-info";

export function StepBasicInfo() {
  const { firstName, lastName, setField } = useClientOnboardingStore();
  const [touched, setTouched] = useState({ firstName: false, lastName: false });
  // Users who signed in with a phone are asked for an optional email
  // here; the phone has its own onboarding step.
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const signedInWithEmail = !!user?.email && !user?.phone;

  return (
    <div className="space-y-7">
      <div className="flex items-start gap-3">
        <span className="bg-secondary text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <User className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-display text-h4 font-semibold tracking-tight">
            Tell us about yourself.
          </h2>
          <p className="text-muted-foreground text-p1 mt-1">
            Your name personalizes communication with designers - both of you
            see real names on the order.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          htmlFor="firstName"
          label="First name"
          required
          error={nameError(touched.firstName, firstName)}
        >
          <Input
            value={firstName}
            onChange={(e) => setField("firstName", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, firstName: true }))}
            placeholder="Ama"
            autoComplete="given-name"
            className="h-11"
          />
        </Field>
        <Field
          htmlFor="lastName"
          label="Last name"
          required
          error={nameError(touched.lastName, lastName)}
        >
          <Input
            value={lastName}
            onChange={(e) => setField("lastName", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, lastName: true }))}
            placeholder="Mensah"
            autoComplete="family-name"
            className="h-11"
          />
        </Field>
      </div>

      {!signedInWithEmail && (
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
