import { cache } from "react";
import { notFound } from "next/navigation";
import { AtelierShowroomView } from "./atelier-showroom-view";
import { ssrGraphQL, GraphQLTransportError } from "@/lib/graphql/ssr-fetch";
import type { GqlAtelierShowroom } from "@/types/graphql";

interface Props {
  params: Promise<{ slug: string }>;
}

const SLUG_RE = /^[a-z0-9-]+$/;

const GET_ATELIER_SHOWROOM = `
  query AtelierShowroom($slug: String!) {
    atelierShowroom(slug: $slug) {
      id
      name
      slug
      description
      logoUrl
      city
      countryCode
      isAcceptingOrders
      backOn
      members { displayName avatarUrl designerSlug isOwner }
      portfolio { url thumbnailUrl caption }
      ratingAvg
      totalReviews
      reviews {
        id orderId reviewerId designerId rating comment photos
        designerResponse designerRespondedAt createdAt
        reviewer { id firstName lastName fullName avatarUrl }
      }
    }
  }
`;

/**
 * One backend round-trip per request for both the metadata and the page;
 * the SSR fetch is cached for a minute like the designer page.
 */
const fetchShowroom = cache(async (slug: string) => {
  if (!SLUG_RE.test(slug)) return null;
  const data = await ssrGraphQL<{ atelierShowroom: GqlAtelierShowroom | null }>(
    GET_ATELIER_SHOWROOM,
    { slug }
  );
  return data.atelierShowroom ?? null;
});

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;

  let atelier: GqlAtelierShowroom | null = null;
  try {
    atelier = await fetchShowroom(slug);
  } catch (err) {
    if (err instanceof GraphQLTransportError) return { title: "Nidlo Atelier" };
    throw err;
  }
  if (!atelier) return { title: "Atelier Not Found - Nidlo" };

  const description =
    atelier.description?.slice(0, 160) ??
    `${atelier.name} is an atelier on Nidlo. See their work and start an order.`;
  const url = `/a/${slug}`;
  const images = atelier.logoUrl ? [{ url: atelier.logoUrl }] : undefined;

  return {
    title: `${atelier.name} - Nidlo Atelier`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website" as const,
      title: `${atelier.name} - Nidlo`,
      description,
      url,
      siteName: "Nidlo",
      images,
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${atelier.name} - Nidlo`,
      description,
      images: atelier.logoUrl ? [atelier.logoUrl] : undefined,
    },
  };
}

export default async function AtelierShowroomPage({ params }: Props) {
  const { slug } = await params;
  const atelier = await fetchShowroom(slug);
  if (!atelier) notFound();

  return <AtelierShowroomView atelier={atelier} />;
}
