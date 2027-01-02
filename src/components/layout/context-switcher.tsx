"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@apollo/client/react";
import {
  Building2,
  Check,
  ChevronsUpDown,
  Plus,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";

import { MY_CONTEXTS } from "@/lib/graphql/queries/auth";
import { switchContextAndReload } from "@/lib/context-switch";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import { activeAtelierId } from "@/lib/context";
import { useFeature } from "@/lib/features";
import { useAuthStore } from "@/lib/stores/auth";
import type { GqlContextOption, MyContextsData } from "@/types/graphql";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const SWITCH_FAILED = "Couldn't switch. Try again.";

function contextValue(option: GqlContextOption): string {
  return option.id ? `${option.kind}:${option.id}` : option.kind;
}

/**
 * Header picker for the context the whole app acts in. The list loads
 * when it opens, or at once for an atelier so the header can name it.
 * Switching clears every cached query and reloads on the dashboard, so
 * nothing from the previous context stays on screen.
 */
export function ContextSwitcher() {
  const enabled = useFeature("account_switcher");
  const ateliersOn = useFeature("ateliers");
  const [switching, setSwitching] = useState(false);
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const atelierId = activeAtelierId(user);
  const current =
    user?.activeContext ?? (user?.isDesigner ? "designer" : "client");

  const { data } = useQuery<MyContextsData>(MY_CONTEXTS, {
    skip: !enabled || (!open && !atelierId),
  });

  if (!enabled || !user) return null;

  const options = data?.myContexts ?? [];
  const personal = options.filter((o) => o.kind !== "organization");
  const ateliers = options.filter((o) => o.kind === "organization");
  const currentName = atelierId
    ? ateliers.find((o) => o.id === atelierId)?.name
    : current === "designer"
      ? "Designer"
      : "Client";
  const canAddProfile = !user.isDesigner || user.isClient === false;

  const choose = async (option: GqlContextOption) => {
    if (contextValue(option) === current) {
      setOpen(false);
      return;
    }
    setSwitching(true);
    try {
      await switchContextAndReload(option.kind, option.id);
    } catch (error) {
      setSwitching(false);
      toast.error(serverErrorMessage(error, SWITCH_FAILED));
    }
  };

  const renderOption = (option: GqlContextOption) => {
    const selected = contextValue(option) === current;
    return (
      <CommandItem
        key={contextValue(option)}
        value={contextValue(option)}
        onSelect={() => void choose(option)}
        disabled={switching}
        aria-current={selected ? "true" : undefined}
      >
        {option.kind === "organization" && (
          <Building2 className="size-4" aria-hidden />
        )}
        <span className="flex-1 truncate">{option.name}</span>
        {selected && <Check className="size-4" aria-label="Current" />}
      </CommandItem>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="max-w-48 gap-1.5"
          aria-label={`Switch context, acting as ${currentName ?? "an atelier"}`}
        >
          <span className="truncate">
            {atelierId ? `Acting as ${currentName ?? "atelier"}` : currentName}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-0">
        <Command value={current}>
          <CommandList>
            <CommandGroup heading="Personal">
              {personal.map(renderOption)}
            </CommandGroup>
            {ateliers.length > 0 && (
              <CommandGroup heading="Ateliers">
                {ateliers.map(renderOption)}
              </CommandGroup>
            )}
          </CommandList>
          {(canAddProfile || ateliersOn) && <CommandSeparator />}
          {atelierId && (
            <FooterLink
              href={`/ateliers/${atelierId}`}
              icon={Settings2}
              onNavigate={() => setOpen(false)}
            >
              Atelier settings
            </FooterLink>
          )}
          {ateliersOn && (
            <FooterLink
              href="/ateliers/new"
              icon={Building2}
              onNavigate={() => setOpen(false)}
            >
              Create an atelier
            </FooterLink>
          )}
          {canAddProfile && (
            <FooterLink
              href="/settings"
              icon={Plus}
              onNavigate={() => setOpen(false)}
            >
              Add a profile
            </FooterLink>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function FooterLink({
  href,
  icon: Icon,
  onNavigate,
  children,
}: {
  href: string;
  icon: typeof Plus;
  onNavigate: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="text-p1 hover:bg-accent focus-visible:ring-ring flex min-h-11 items-center gap-2 px-3 outline-none last:rounded-b-md focus-visible:ring-2"
    >
      <Icon className="size-4" aria-hidden />
      {children}
    </Link>
  );
}
