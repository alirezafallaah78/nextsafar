import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DestinationsPage from "@/components/destinations/DestinationsPage";
import {
  CategoryHero,
  CategoryHeroInfo,
  getDestinationCityHeroInfoProps,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getCategorySubtitle } from "@/components/shared/hero/presets";
import { getDestinationCategories, getWpDestinations } from "@/lib/api/destinations-wp";

interface Props {
  params: Promise<{ country: string; city: string }>;
}

export async function generateStaticParams() {
  const { countries } = await getDestinationCategories();
  return countries.flatMap((c) => c.cities.map((ci) => ({ country: c.slug, city: ci.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: countrySlug, city: citySlug } = await params;
  const { countries } = await getDestinationCategories();

  const country = countries.find((c) => c.slug === countrySlug);
  if (!country) return { title: "کشور یافت نشد" };
  const city = country.cities.find((c) => c.slug === citySlug);
  if (!city) return { title: "شهر یافت نشد" };

  const destinations = await getWpDestinations();
  const count = destinations.filter(
    (d) => (d.city_slug || d.city) === city.slug && (d.country_slug || d.country) === country.slug,
  ).length;

  return {
    title: `مقاصد گردشگری ${city.name}، ${country.name}`,
    description: `لیست کامل ${count} مقصد گردشگری در ${city.name}. بهترین جاذبه‌های طبیعی و تاریخی.`,
    openGraph: {
      title: `مقاصد گردشگری ${city.name}`,
      description: `${count} مقصد در ${city.name}، ${country.name}`,
      images: [city.banner || city.image],
    },
  };
}

export default async function CityPage({ params }: Props) {
  const { country: countrySlug, city: citySlug } = await params;
  const { countries } = await getDestinationCategories();

  const country = countries.find((c) => c.slug === countrySlug);
  if (!country) notFound();
  const city = country.cities.find((c) => c.slug === citySlug);
  if (!city) notFound();

  const all = await getWpDestinations();
  const cityDestinations = all.filter(
    (d) => (d.city_slug || d.city) === city.slug && (d.country_slug || d.country) === country.slug,
  );

  const heroInfoProps = getDestinationCityHeroInfoProps(city.name, country.name, cityDestinations.length);

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" media="(min-width: 768px)" href={city.banner || city.image} fetchPriority="high" />

      <CategoryHero
        image={city.banner || city.image}
        alt={`مقاصد گردشگری ${city.name}`}
        srTitle={`مقاصد گردشگری ${city.name} - بهترین جاذبه‌های ${city.name} در ${country.name}`}
      />
      <CategoryHeroInfo {...heroInfoProps} description={getCategorySubtitle("destinations", city.name)} showFeatures={false} />

      <Suspense fallback={<ListingSkeleton />}>
        <DestinationsPage data={{ destinations: cityDestinations }} categoryDescription={city.description} />
      </Suspense>
    </>
  );
}