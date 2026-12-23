"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  SOCIAL_PLATFORMS,
  type SocialLinksMap,
  type SocialPlatform,
} from "@/lib/utils/social-links";

interface SocialLinksEditorProps {
  value: SocialLinksMap;
  onChange: (next: SocialLinksMap) => void;
  /** Optional id prefix so multiple instances on one page don't collide. */
  idPrefix?: string;
}

/**
 * Profile-edit form section. Lists every supported platform with a
 * value input + per-link Public switch. Both are optional; an empty
 * value is treated as "link not provided" and dropped by the backend
 * on save. Public defaults to false (privacy-first, designer opts in).
 */
export function SocialLinksEditor({
  value,
  onChange,
  idPrefix = "social",
}: SocialLinksEditorProps) {
  const handleValueChange = (platform: SocialPlatform, raw: string) => {
    const next: SocialLinksMap = { ...value };
    if (raw.trim() === "") {
      delete next[platform];
    } else {
      next[platform] = {
        value: raw,
        public: next[platform]?.public ?? false,
      };
    }
    onChange(next);
  };

  const handlePublicToggle = (platform: SocialPlatform, isPublic: boolean) => {
    const current = value[platform];
    if (!current) return;
    onChange({
      ...value,
      [platform]: { value: current.value, public: isPublic },
    });
  };

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-p2 leading-relaxed">
        Add the links you want clients to find you on. Each one is hidden by
        default. Flip Public on the ones you&apos;re happy to share from your
        profile. Leave the rest blank.
      </p>

      <ul className="border-border/60 divide-border/60 divide-y rounded-2xl border">
        {SOCIAL_PLATFORMS.map((meta) => {
          const entry = value[meta.key];
          const inputId = `${idPrefix}-${meta.key}`;
          const Icon = meta.icon;
          return (
            <li key={meta.key} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    entry ? "text-copper" : "text-muted-foreground"
                  )}
                  aria-hidden
                />
                <Label
                  htmlFor={inputId}
                  className="text-p1 w-28 shrink-0 font-medium"
                >
                  {meta.label}
                </Label>
                <Input
                  id={inputId}
                  value={entry?.value ?? ""}
                  onChange={(e) => handleValueChange(meta.key, e.target.value)}
                  placeholder={meta.placeholder}
                  className="bg-card h-11 flex-1"
                />
              </div>
              <div className="mt-2 flex items-center justify-end gap-2 pl-7">
                <span
                  className={cn(
                    "text-p2",
                    entry?.public ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {entry?.public ? "Public" : "Private"}
                </span>
                <Switch
                  checked={!!entry?.public}
                  onCheckedChange={(checked) =>
                    handlePublicToggle(meta.key, checked)
                  }
                  disabled={!entry}
                  aria-label={`Make ${meta.label} public`}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
