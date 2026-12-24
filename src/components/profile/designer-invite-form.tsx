"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { toast } from "sonner";

import { BECOME_DESIGNER } from "@/lib/graphql/mutations/auth";
import type { BecomeDesignerData } from "@/types/graphql";
import { useAuthStore } from "@/lib/stores/auth";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { refreshAuthUser } from "@/lib/auth/auth-user";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/ui/glass-card";

const INVITE_FAILED = "Couldn't check your invite code. Try again.";

/**
 * Designer signup is invite-only: this asks for the code an admin sent,
 * adds the designer profile, then opens designer onboarding (or the
 * given destination).
 */
export function DesignerInviteForm({
  onBack,
  destination = "/onboarding",
}: {
  onBack: () => void;
  destination?: string;
}) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [becomeDesigner, { loading }] = useMutation(BECOME_DESIGNER);
  const [inviteCode, setInviteCode] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const inviteRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const { data } = await becomeDesigner({
        variables: { inviteCode: inviteCode.trim() },
      });
      const result = data as BecomeDesignerData | undefined;

      if (result?.becomeDesigner) {
        setUser({
          ...user!,
          isDesigner: true,
        });
        // Pull the new designer profile (slug) into the store now.
        void refreshAuthUser().catch(() => undefined);
        toast.success("Welcome to Nidlo!");
        router.push(destination);
      }
    } catch (error) {
      setInviteError(serverErrorMessage(error, INVITE_FAILED));
      inviteRef.current?.focus();
    }
  };

  return (
    <GlassCard variant="solid" className="p-6 sm:p-8">
      <header className="mb-7">
        <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
          Enter your designer invite
        </h1>
        <p className="text-muted-foreground text-p1 mt-1.5">
          Nidlo designers join by invitation. Enter the code we sent you.
        </p>
      </header>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Field
          htmlFor="invite-code"
          label="Invite code"
          required
          error={inviteError}
        >
          <Input
            ref={inviteRef}
            value={inviteCode}
            onChange={(e) => {
              setInviteCode(e.target.value);
              setInviteError(null);
            }}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            className="text-p3 md:text-p3 h-11"
          />
        </Field>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onBack}
            disabled={loading}
          >
            Back
          </Button>
          <Button
            type="submit"
            size="lg"
            className="flex-1"
            disabled={inviteCode.trim() === ""}
            loading={loading}
            loadingLabel="Checking..."
          >
            Continue as designer
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
