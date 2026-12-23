"use client";

import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  SOCIAL_PLATFORMS,
  parseSocialLinks,
  type SocialPlatform,
} from "@/lib/utils/social-links";

interface SocialLinksSectionProps {
  /** Raw GraphQL value (JSON-typed) for `designerProfile.socialLinks`. */
  links: unknown;
}

/**
 * Public-profile render of the designer's off-platform handles. The
 * backend already scrubs entries where `public !== true` for non-owner
 * requests, so this component just trusts what it gets. Renders only
 * the platforms with a non-empty value; if none qualify, renders null
 * so the SectionBlock isn't rendered.
 */
export function SocialLinksSection({ links }: SocialLinksSectionProps) {
  const parsed = parseSocialLinks(links);
  const visible = SOCIAL_PLATFORMS.filter((meta) => parsed[meta.key]?.value);
  if (visible.length === 0) {
    return null;
  }

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {visible.map((meta) => {
        const entry = parsed[meta.key as SocialPlatform];
        if (!entry) return null;
        const Icon = meta.icon;
        const url = meta.toUrl(entry.value);
        return (
          <li key={meta.key}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer me"
              className={cn(
                "border-border/60 bg-card hover:border-copper/40 hover:bg-card/80",
                "group text-p1 flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2",
                "focus-visible:ring-ring focus-visible:ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                "transition-colors duration-200"
              )}
            >
              <Icon className="text-copper h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-medium">
                {meta.label}
              </span>
              <ExternalLink
                className="text-muted-foreground group-hover:text-copper h-3.5 w-3.5 shrink-0 transition-colors"
                aria-hidden
              />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
