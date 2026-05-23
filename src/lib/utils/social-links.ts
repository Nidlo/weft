import {
  AtSign,
  Brush,
  Dribbble,
  Facebook,
  Ghost,
  Globe,
  Image as ImageIcon,
  Instagram,
  Linkedin,
  MessageCircle,
  Music2,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";

/**
 * Per-platform metadata for the designer social-links editor + public
 * render. Catalog order = display order on both surfaces. Mirrors the
 * backend `App\Services\Profile\SocialLinks` catalog (the backend is
 * the source of truth for normalization; this list is what the FE
 * shows).
 */

export type SocialPlatform =
  | "website"
  | "instagram"
  | "tiktok"
  | "facebook"
  | "twitter"
  | "youtube"
  | "linkedin"
  | "pinterest"
  | "snapchat"
  | "whatsapp"
  | "behance"
  | "dribbble"
  | "threads";

export interface SocialPlatformMeta {
  key: SocialPlatform;
  label: string;
  placeholder: string;
  icon: LucideIcon;
  /** Build a clickable URL from the stored handle. */
  toUrl: (value: string) => string;
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
  {
    key: "website",
    label: "Website",
    placeholder: "https://your-portfolio.com",
    icon: Globe,
    toUrl: (v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`),
  },
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "your_handle",
    icon: Instagram,
    toUrl: (v) => `https://instagram.com/${v}`,
  },
  {
    key: "tiktok",
    label: "TikTok",
    placeholder: "your_handle",
    icon: Music2,
    toUrl: (v) => `https://tiktok.com/@${v}`,
  },
  {
    key: "facebook",
    label: "Facebook",
    placeholder: "your.page",
    icon: Facebook,
    toUrl: (v) => `https://facebook.com/${v}`,
  },
  {
    key: "twitter",
    label: "X (Twitter)",
    placeholder: "your_handle",
    icon: Twitter,
    toUrl: (v) => `https://x.com/${v}`,
  },
  {
    key: "youtube",
    label: "YouTube",
    placeholder: "your_handle",
    icon: Youtube,
    toUrl: (v) => `https://youtube.com/@${v}`,
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    placeholder: "your-name",
    icon: Linkedin,
    toUrl: (v) => `https://linkedin.com/in/${v}`,
  },
  {
    key: "pinterest",
    label: "Pinterest",
    placeholder: "your_handle",
    icon: ImageIcon,
    toUrl: (v) => `https://pinterest.com/${v}`,
  },
  {
    key: "snapchat",
    label: "Snapchat",
    placeholder: "your_handle",
    icon: Ghost,
    toUrl: (v) => `https://snapchat.com/add/${v}`,
  },
  {
    key: "whatsapp",
    label: "WhatsApp Business",
    placeholder: "+233 24 555 0101",
    icon: MessageCircle,
    toUrl: (v) => `https://wa.me/${v.replace(/\D+/g, "")}`,
  },
  {
    key: "behance",
    label: "Behance",
    placeholder: "your_handle",
    icon: Brush,
    toUrl: (v) => `https://behance.net/${v}`,
  },
  {
    key: "dribbble",
    label: "Dribbble",
    placeholder: "your_handle",
    icon: Dribbble,
    toUrl: (v) => `https://dribbble.com/${v}`,
  },
  {
    key: "threads",
    label: "Threads",
    placeholder: "your_handle",
    icon: AtSign,
    toUrl: (v) => `https://threads.net/@${v}`,
  },
];

export interface SocialLinkEntry {
  value: string;
  public: boolean;
}

export type SocialLinksMap = Partial<Record<SocialPlatform, SocialLinkEntry>>;

/**
 * Treat the GraphQL response (which can be null / partial / missing
 * the public flag) as a typed map. Anything unrecognised is dropped.
 */
export function parseSocialLinks(raw: unknown): SocialLinksMap {
  if (raw === null || raw === undefined || typeof raw !== "object") {
    return {};
  }
  const out: SocialLinksMap = {};
  for (const meta of SOCIAL_PLATFORMS) {
    const entry = (raw as Record<string, unknown>)[meta.key];
    if (entry && typeof entry === "object") {
      const value = (entry as { value?: unknown }).value;
      const isPublic = (entry as { public?: unknown }).public;
      if (typeof value === "string" && value !== "") {
        out[meta.key] = { value, public: Boolean(isPublic) };
      }
    } else if (typeof entry === "string" && entry !== "") {
      out[meta.key] = { value: entry, public: false };
    }
  }
  return out;
}
