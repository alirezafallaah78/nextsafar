import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import HotelsPage from "@/components/hotels/HotelsPage";
import { CategoryHero, CategoryHeroInfo, getCityHeroInfoProps } from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getCategorySubtitle } from "@/components/shared/hero/presets";
import { getHotelCategories, getWpHotels } from "@/lib/api/hotels-wp";

interface Props {
  params: Promise<{ country: string; city: string }>;
}

export async function generateStaticParams() {
  const { countries } = await getHotelCategories();
  return countries.flatMap((c) => c.cities.map((ci) => ({ country: c.slug, city: ci.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: countrySlug, city: citySlug } = await params;
  const { countries } = await getHotelCategories();

  const country = countries.find((c) => c.slug === countrySlug);
  if (!country) return { title: "کشور یافت نشد" };
  const city = country.cities.find((c) => c.slug === citySlug);
  if (!city) return { title: "شهر یافت نشد" };

  const hotels = await getWpHotels();
  const hotelCount = hotels.filter(
    (h) => (h.city_slug || h.city) === city.slug && (h.country_slug || h.country) === country.slug,
  ).length;

  return {
    title: `هتل‌های ${city.name}، ${country.name}`,
    description: `لیست کامل ${hotelCount} هتل در ${city.name}.`,
    openGraph: {
      title: `هتل‌های ${city.name}`,
      description: `${hotelCount} هتل در ${city.name}، ${country.name}`,
      images: [city.banner || city.image],
    },
  };
}

export default async function CityPage({ params }: Props) {
  const { country: countrySlug, city: citySlug } = await params;
  const { countries } = await getHotelCategories();

  const country = countries.find((c) => c.slug === countrySlug);
  if (!country) notFound();
  const city = country.cities.find((c) => c.slug === citySlug);
  if (!city) notFound();

  const allHotels = await getWpHotels();
  const cityHotels = allHotels.filter(
    (h) => (h.city_slug || h.city) === city.slug && (h.country_slug || h.country) === country.slug,
  );

  const heroInfoProps = getCityHeroInfoProps(city.name, country.name, cityHotels.length);

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" media="(min-width: 768px)" href={city.banner || city.image} fetchPriority="high" />

      <CategoryHero
        image={city.banner || city.image}
        alt={`هتل‌های ${city.name} - رزرو آنلاین`}
        srTitle={`هتل‌های ${city.name} - رزرو آنلاین بهترین هتل‌های ${city.name} در ${country.name}`}
      />
      <CategoryHeroInfo {...heroInfoProps} description={getCategorySubtitle("hotels", city.name)} showFeatures={false} />

      <Suspense fallback={<ListingSkeleton />}>
        <HotelsPage data={{ hotels: cityHotels }} categoryDescription={city.description} />
      </Suspense>
    </>
  );
}