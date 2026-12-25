import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/config";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface SlugEntry {
  slug: string;
  updatedAt: string;
}

async function fetchSlugs(
  field: "designerSlugs" | "atelierSlugs"
): Promise<SlugEntry[]> {
  if (!API_URL) return [];

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `query { ${field} { slug updatedAt } }`,
      }),
      next: { revalidate: 3600 },
    });

    const json = await res.json();
    return json?.data?.[field] ?? [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, atelierSlugs] = await Promise.all([
    fetchSlugs("designerSlugs"),
    fetchSlugs("atelierSlugs"),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: APP_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${APP_URL}/search`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${APP_URL}/auth`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${APP_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${APP_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${APP_URL}/cookies`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${APP_URL}/data-deletion`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const designerPages: MetadataRoute.Sitemap = slugs.map((entry) => ({
    url: `${APP_URL}/designer/${entry.slug}`,
    lastModified: new Date(entry.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const atelierPages: MetadataRoute.Sitemap = atelierSlugs.map((entry) => ({
    url: `${APP_URL}/a/${entry.slug}`,
    lastModified: new Date(entry.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticPages, ...designerPages, ...atelierPages];
}
