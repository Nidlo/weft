"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client/react";
import { Check, Scissors, Shirt, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { BECOME_DESIGNER } from "@/lib/graphql/mutations/auth";
import type { BecomeDesignerData } from "@/types/graphql";
import { useAuthStore } from "@/lib/stores/auth";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { refreshAuthUser } from "@/lib/auth/auth-user";

type Role = "CLIENT" | "DESIGNER";

interface RoleOption {
  key: Role;
  title: string;
  description: string;
  icon: LucideIcon;
}

const ROLES: RoleOption[] = [
  {
    key: "CLIENT",
    title: "I want clothes made",
    description: "Find designers, place orders, and track your garments.",
    icon: Shirt,
  },
  {
    key: "DESIGNER",
    title: "I'm a designer",
    description: "Get clients, manage orders, and grow your fashion business.",
    icon: Scissors,
  },
];

const INVITE_FAILED = "Couldn't check your invite code. Try again.";

export default function RoleSelectionPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  // The role chooser is the authed-but-not-onboarded interstitial. Anyone
  // already onboarded gets bounced to /dashboard by the guard itself -
  // this page no longer rolls its own redirect / loading state.
  // (FE-NIDLO-AUTH-18 / audit H6)
  const { isReady } = useAuthGuard({ redirectOnboardedTo: "/dashboard" });
  const [becomeDesigner, { loading }] = useMutation(BECOME_DESIGNER);
  const [role, setRole] = useState<Role | null>(null);
  // Designer signup is invite-only: picking "Designer" asks for the code
  // an admin sent before the account becomes a designer.
  const [askingInvite, setAskingInvite] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const inviteRef = useRef<HTMLInputElement>(null);

  if (!isReady) {
    return (
      <GlassCard variant="solid" className="p-6 sm:p-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-2 h-5 w-72 max-w-full" />
        <div className="mt-7 space-y-3">
          {ROLES.map((option) => (
            <Skeleton
              key={option.key}
              className="h-41 w-full rounded-xl sm:h-28"
            />
          ))}
        </div>
        <Skeleton className="mt-6 h-13 w-full rounded-lg" />
      </GlassCard>
    );
  }

  const handleContinue = (event: React.FormEvent) => {
    event.preventDefault();
    if (role === "DESIGNER") {
      setAskingInvite(true);
      return;
    }
    if (role === "CLIENT") {
      toast.success("Welcome to Nidlo!");
      router.push("/onboarding/client");
    }
  };

  const handleInviteSubmit = async (event: React.FormEvent) => {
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
        router.push("/onboarding");
      }
    } catch (error) {
      setInviteError(serverErrorMessage(error, INVITE_FAILED));
      inviteRef.current?.focus();
    }
  };

  if (askingInvite) {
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
        <form onSubmit={handleInviteSubmit} noValidate className="space-y-6">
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
              onClick={() => {
                setAskingInvite(false);
                setInviteError(null);
              }}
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

  return (
    <GlassCard variant="solid" className="p-6 sm:p-8">
      <header className="mb-7">
        <h1 className="text-display text-h2 leading-tight font-semibold tracking-tight">
          How will you use Nidlo?
        </h1>
        <p className="text-muted-foreground text-p1 mt-1.5">
          Pick one to get started - you can switch later.
        </p>
      </header>

      <form onSubmit={handleContinue}>
        <fieldset className="space-y-3">
          <legend className="sr-only">How will you use Nidlo?</legend>
          {ROLES.map((option) => {
            const Icon = option.icon;
            return (
              <label
                key={option.key}
                className={cn(
                  "group anim-slide-up bg-card border-border flex min-h-11 cursor-pointer flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border p-4 transition-colors sm:flex-nowrap sm:p-5",
                  "hover:border-foreground/30",
                  "has-[:checked]:border-foreground has-[:checked]:shadow-1",
                  "has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-background has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-offset-2"
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.key}
                  checked={role === option.key}
                  onChange={() => setRole(option.key)}
                  className="sr-only"
                />
                <span className="bg-secondary text-foreground group-has-[:checked]:bg-foreground group-has-[:checked]:text-background flex size-12 shrink-0 items-center justify-center rounded-lg transition-colors">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-auto">
                  <span className="text-display text-h4 block font-semibold tracking-tight">
                    {option.title}
                  </span>
                  <span className="text-muted-foreground text-p1 mt-1 block">
                    {option.description}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="border-border group-has-[:checked]:border-foreground group-has-[:checked]:bg-foreground group-has-[:checked]:text-background ml-auto flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors sm:ml-0"
                >
                  <Check className="invisible size-4 group-has-[:checked]:visible" />
                </span>
              </label>
            );
          })}
        </fieldset>

        <Button
          type="submit"
          size="lg"
          className="mt-6 w-full"
          disabled={!role}
        >
          Continue
        </Button>
      </form>

      <p className="text-muted-foreground text-p2 mt-6 text-center">
        Designers and clients can both browse and place orders.
      </p>
    </GlassCard>
  );
}
