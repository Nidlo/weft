"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { Eye } from "lucide-react";
import { toast } from "sonner";

import { SET_ORDER_MEMBER_PERMISSION } from "@/lib/graphql/mutations/atelier";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import type { GqlOrderMemberAccess, OrderViewerKey } from "@/types/graphql";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const PARTS: { key: OrderViewerKey; label: string }[] = [
  { key: "see_price", label: "Price" },
  { key: "see_cost_book", label: "Cost book" },
  { key: "see_materials", label: "Materials" },
  { key: "see_comments", label: "Comments" },
];

interface MemberAccessSheetProps {
  orderId: string;
  members: GqlOrderMemberAccess[];
  /** Reload the order once a setting changed. */
  onChanged: () => void;
}

/**
 * Lets the atelier owner open up or close one part of this order for one
 * member, over what their role gives, or go back to the role.
 */
export function MemberAccessSheet({
  orderId,
  members,
  onChanged,
}: MemberAccessSheetProps) {
  const [setPermission] = useMutation(SET_ORDER_MEMBER_PERMISSION);
  const [busy, setBusy] = useState<string | null>(null);

  const change = async (
    member: GqlOrderMemberAccess,
    key: OrderViewerKey,
    allowed: boolean | null
  ) => {
    setBusy(`${member.userId}:${key}`);
    try {
      await setPermission({
        variables: { orderId, userId: member.userId, permission: key, allowed },
      });
      onChanged();
    } catch (e) {
      toast.error(serverErrorMessage(e, "Couldn't change that. Try again."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="lg" className="gap-1.5">
          <Eye className="size-4" aria-hidden />
          Who sees what
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Who sees what on this order</SheetTitle>
          <SheetDescription>
            Each member sees what their role allows. Change it here for this
            order only.
          </SheetDescription>
        </SheetHeader>
        <ul className="space-y-4 px-4 pb-6">
          {members.map((member) => (
            <li key={member.userId} className="space-y-2">
              <p className="text-p1 font-medium">
                {member.name}
                {member.roleName && (
                  <span className="text-muted-foreground font-normal">
                    {" "}
                    ({member.roleName})
                  </span>
                )}
              </p>
              {PARTS.map(({ key, label }) => {
                const override = member.overrides.find(
                  (o) => o.permission === key
                );
                const id = `access-${member.userId}-${key}`;
                return (
                  <div key={key} className="flex items-center gap-3">
                    <Switch
                      id={id}
                      checked={member.permissions.includes(key)}
                      disabled={busy === `${member.userId}:${key}`}
                      onCheckedChange={(checked) =>
                        void change(member, key, checked)
                      }
                    />
                    <label htmlFor={id} className="text-p1 flex-1">
                      {label}
                    </label>
                    {override && (
                      <>
                        <Badge variant="outline">This order</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void change(member, key, null)}
                          aria-label={`Use role default for ${label} for ${member.name}`}
                        >
                          Use role default
                        </Button>
                      </>
                    )}
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
