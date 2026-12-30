import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DestinationsPage from "@/components/destinations/DestinationsPage";
import DestinationCategoriesSection from "@/components/destinations/DestinationCategoriesSection";
import DestinationDetailPage from "@/components/destinations/single/DestinationDetailPage";
import {
  CategoryHero,
  CategoryHeroInfo,
  getDestinationCountryHeroInfoProps,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getCategorySubtitle } from "@/components/shared/hero/presets";
import { SITE } from "@/lib/constants/site";
import {
  getWpDestinations,
  getWpDestinationBySlug,
  getDestinationCategories,
  pickSimilarDestinations,
  pickRegionDestinations,
} from "@/lib/api/destinations-wp";

interface Props {
  params: Promise<{ country: string }>;
}

export async function generateStaticParams() {
  const [{ countries }, destinations] = await Promise.all([
    getDestinationCategories(),
    getWpDestinations(),
  ]);
  return [
    ...countries.map((c) => ({ country: c.slug })),
    ...destinations.map((d) => ({ country: d.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const { countries } = await getDestinationCategories();

  /* ═══ کشور ═══ */
  const country = countries.find((c) => c.slug === slug);
  if (country) {
    const destinations = await getWpDestinations();
    const count = destinations.filter((d) => (d.country_slug || d.country) === country.slug).length;
    return {
      title: `مقاصد گردشگری ${country.name} | سفر بعدی ایرانیان`,
      description: `لیست کامل ${count} مقصد گردشگری در ${country.name} و ${country.cities.length} شهر مختلف.`,
      openGraph: {
        title: `مقاصد گردشگری ${country.name}`,
        description: `${count} مقصد در ${country.name}`,
        images: [country.banner || country.image],
      },
    };
  }

  /* ═══ پست مقصد (فلت) ═══ */
  const destination = await getWpDestinationBySlug(slug);
  if (destination) {
    return {
      title: `${destination.title} | سفر بعدی ایرانیان`,
      description: destination.description?.slice(0, 160),
      alternates: { canonical: `${SITE.url}/destinations/${destination.slug}` },
      openGraph: {
        type: "article",
        title: destination.title,
        description: destination.description?.slice(0, 160),
        images: [destination.image],
      },
    };
  }

  return { title: "یافت نشد" };
}

export default async function CountryOrDestinationPage({ params }: Props) {
  const { country: slug } = await params;
  const { countries } = await getDestinationCategories();

  /* ═══ حالت ۱: صفحه کشور ═══ */
  const country = countries.find((c) => c.slug === slug);
  if (country) {
    const all = await getWpDestinations();
    const countryDestinations = all.filter((d) => (d.country_slug || d.country) === country.slug);
    const heroInfoProps = getDestinationCountryHeroInfoProps(
      country.name,
      countryDestinations.length,
      country.cities.length,
    );

    return (
      <>
        <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" as="image" href={country.banner || country.image} fetchPriority="high" />

        <CategoryHero
          image={country.banner || country.image}
          alt={`مقاصد گردشگری ${country.name}`}
          srTitle={`مقاصد گردشگری ${country.name} - بهترین جاذبه‌های ${country.name}`}
        />
        <CategoryHeroInfo {...heroInfoProps} description={getCategorySubtitle("destinations", country.name)} showFeatures={false} />

        {country.cities.length > 0 && (
          <DestinationCategoriesSection
            title={`شهرهای ${country.name}`}
            subtitle="شهر مورد نظر خود را انتخاب کنید"
            citiesOnly
            countries={[{ id: country.id, name: country.name, slug: country.slug, image: country.image }]}
            cities={country.cities}
            initialCountryId={country.id}
            videoSrc={["/videos/destination-intro.webm"]}
            videoPoster="/images/categories/video-poster.webp"
          />
        )}

        <Suspense fallback={<ListingSkeleton />}>
          <DestinationsPage data={{ destinations: countryDestinations }} categoryDescription={country.description} />
        </Suspense>
      </>
    );
  }

  /* ═══ حالت ۲: پست مقصد (فلت) — دقیقاً مثل هتل ═══ */
  const destination = await getWpDestinationBySlug(slug);
  if (destination) {
    const all = await getWpDestinations();

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "TouristAttraction",
      name: destination.title,
      description: destination.description,
      image: destination.gallery?.length ? destination.gallery : [destination.image],
      address: {
        "@type": "PostalAddress",
        addressLocality: destination.city_name || destination.city,
        addressCountry: destination.country_name || destination.country,
        streetAddress: destination.address,
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: destination.coordinates.lat,
        longitude: destination.coordinates.lng,
      },
      aggregateRating: destination.rating
        ? { "@type": "AggregateRating", ratingValue: destination.rating, reviewCount: destination.reviews || 1 }
        : undefined,
      isAccessibleForFree: destination.price_level === "رایگان",
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <DestinationDetailPage
          destination={destination}
          similarDestinations={pickSimilarDestinations(destination, all)}
          regionDestinations={pickRegionDestinations(destination, all)}
        />
      </>
    );
  }

  notFound();
}