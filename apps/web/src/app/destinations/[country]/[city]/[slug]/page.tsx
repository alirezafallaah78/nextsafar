import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DestinationDetailPage from "@/components/destinations/single/DestinationDetailPage";
import destinationsData from "@/data/destinations.json";
import type { Destination } from "@/types/destination";
import { SITE } from "@/lib/constants/site";
import { destinationUrl } from "@/lib/destination";

interface Props {
  params: Promise<{ country: string; city: string; slug: string }>;
}

const all = destinationsData.destinations as Destination[];
const find = (slug: string) => all.find((d) => d.slug === slug);

export async function generateStaticParams() {
  return all.map((d) => ({ country: d.country, city: d.city, slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = find(slug);
  if (!d) return { title: "یافت نشد" };

  return {
    title: d.title,
    description: d.description?.slice(0, 160),
    alternates: { canonical: `${SITE.url}${destinationUrl(d)}` },
    openGraph: {
      type: "article",
      title: d.title,
      description: d.description?.slice(0, 160),
      images: [d.image],
    },
  };
}

export default async function DestinationPostPage({ params }: Props) {
  const { country, city, slug } = await params;
  const d = find(slug);
  if (!d || d.country !== country || d.city !== city) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: d.title,
    description: d.description,
    image: d.gallery?.length ? d.gallery : [d.image],
    address: { "@type": "PostalAddress", addressLocality: d.city, addressCountry: d.country, streetAddress: d.address },
    geo: { "@type": "GeoCoordinates", latitude: d.coordinates.lat, longitude: d.coordinates.lng },
    aggregateRating: d.rating
      ? { "@type": "AggregateRating", ratingValue: d.rating, reviewCount: d.reviews || 1 }
      : undefined,
    isAccessibleForFree: d.price_level === "رایگان",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <DestinationDetailPage destination={d} />
    </>
  );
}