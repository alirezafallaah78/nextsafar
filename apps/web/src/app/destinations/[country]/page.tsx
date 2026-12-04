// src/app/destinations/[country]/page.tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DestinationsPage from "@/components/destinations/DestinationsPage";
import DestinationDetailPage from "@/components/destinations/single/DestinationDetailPage";
import {
  CategoryHero,
  CategoryHeroInfo,
  getDestinationCountryHeroInfoProps,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import destinationsData from "@/data/destinations.json";
import categoriesData from "@/data/mock/destination-categories.json";
import type { DestinationsData, Destination } from "@/types/destination";

export const revalidate = 3600;

interface Props {
  params: Promise<{ country: string }>;
}

/* ═══ Resolverها ═══ */
const findCountry = (slug: string) =>
  categoriesData.countries.find((c) => c.slug === slug);

const findDestination = (slug: string) =>
  destinationsData.destinations.find((d) => d.slug === slug) as
    | Destination
    | undefined;

const citiesOfCountry = (countrySlug: string) =>
  categoriesData.cities.filter((c) => {
    const parent = categoriesData.countries.find((co) => co.id === c.countryId);
    return parent?.slug === countrySlug;
  });

/* ═══ SSG: هم کشورها هم تک‌مقصد ═══ */
export async function generateStaticParams() {
  return [
    ...categoriesData.countries.map((c) => ({ country: c.slug })),
    ...destinationsData.destinations.map((d) => ({ country: d.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params;

  const country = findCountry(slug);
  if (country) {
    const count = destinationsData.destinations.filter(
      (d) => d.country === country.slug,
    ).length;
    const cityCount = citiesOfCountry(country.slug).length;
    return {
      title: `مقاصد گردشگری ${country.name} | سفر بعدی ایرانیان`,
      description: `لیست کامل ${count} مقصد گردشگری در ${country.name} و ${cityCount} شهر مختلف.`,
      openGraph: {
        title: `مقاصد گردشگری ${country.name}`,
        description: `${count} مقصد در ${country.name}`,
        images: [country.image],
      },
    };
  }

  const destination = findDestination(slug);
  if (destination) {
    return {
      title: `${destination.title} | سفر بعدی ایرانیان`,
      description: destination.description?.slice(0, 160),
      openGraph: {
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

  /* ═══ حالت ۱: صفحه‌ی کشور (لیستینگ) ═══ */
  const country = findCountry(slug);
  if (country) {
    const countryDestinations = destinationsData.destinations.filter(
      (d) => d.country === country.slug,
    );
    const countryCities = citiesOfCountry(country.slug);
    const data: DestinationsData = { destinations: countryDestinations };

    const heroInfoProps = getDestinationCountryHeroInfoProps(
      country.name,
      countryDestinations.length,
      countryCities.length,
    );

    return (
      <>
        <link
          rel="preload"
          href="/fonts/IRANSansX-Bold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="preload" as="image" href={country.image} fetchPriority="high" />

        <CategoryHero
          image={country.image}
          alt={`مقاصد گردشگری ${country.name}`}
          srTitle={`مقاصد گردشگری ${country.name} - بهترین جاذبه‌های ${country.name}`}
        />

        <CategoryHeroInfo {...heroInfoProps} showFeatures={false} />

        <Suspense fallback={<ListingSkeleton />}>
          <DestinationsPage data={data} />
        </Suspense>
      </>
    );
  }

  /* ═══ حالت ۲: صفحه‌ی تک‌مقصد (جزئیات) ═══ */
  const destination = findDestination(slug);
  if (destination) {
    return <DestinationDetailPage destination={destination} />;
  }

  notFound();
}