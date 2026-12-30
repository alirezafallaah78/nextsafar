import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import GuidesPage from "@/components/guides/GuidesPage";
import {
  CategoryHero,
  CategoryHeroInfo,
  CATEGORY_HERO_IMAGES,
  getGuideCityHeroInfoProps,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getCategorySubtitle } from "@/components/shared/hero/presets";
import { getGuideCategories, getWpGuides } from "@/lib/api/guides-wp";

interface Props {
  params: Promise<{ country: string; city: string }>;
}

export async function generateStaticParams() {
  const { countries } = await getGuideCategories();
  return countries.flatMap((c) => c.cities.map((ci) => ({ country: c.slug, city: ci.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: countrySlug, city: citySlug } = await params;
  const { countries } = await getGuideCategories();

  const country = countries.find((c) => c.slug === countrySlug);
  if (!country) return { title: "کشور یافت نشد" };
  const city = country.cities.find((c) => c.slug === citySlug);
  if (!city) return { title: "شهر یافت نشد" };

  const guides = await getWpGuides();
  const guideCount = guides.filter(
    (g) => g.city_slug === city.slug && g.country_slug === country.slug,
  ).length;

  return {
    title: `راهنمای سفر به ${city.name}، ${country.name}`,
    description: `راهنمای کامل سفر به ${city.name}؛ ${guideCount} مقاله درباره جاذبه‌ها، هزینه‌ها و نکته‌های سفر.`,
    openGraph: {
      title: `راهنمای سفر به ${city.name}`,
      description: `${guideCount} راهنمای سفر در ${city.name}، ${country.name}`,
      images: [city.banner || city.image],
    },
  };
}

export default async function GuideCityPage({ params }: Props) {
  const { country: countrySlug, city: citySlug } = await params;
  const { countries } = await getGuideCategories();

  const country = countries.find((c) => c.slug === countrySlug);
  if (!country) notFound();
  const city = country.cities.find((c) => c.slug === citySlug);
  if (!city) notFound();

  const allGuides = await getWpGuides();
  const cityGuides = allGuides.filter(
    (g) => g.city_slug === city.slug && g.country_slug === country.slug,
  );

  const heroImage = city.banner || city.image || CATEGORY_HERO_IMAGES.guides;
  const heroInfo = getGuideCityHeroInfoProps(city.name, country.name, cityGuides.length);

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" media="(min-width: 768px)" href={heroImage} fetchPriority="high" />

      <CategoryHero
        image={heroImage}
        alt={`راهنمای سفر به ${city.name}`}
        srTitle={`راهنمای سفر به ${city.name} در ${country.name} - سفر بعدی ایرانیان`}
      />
      <CategoryHeroInfo {...heroInfo} description={getCategorySubtitle("guides", city.name)} />

      <Suspense fallback={<ListingSkeleton />}>
        <GuidesPage data={{ guides: cityGuides }} categoryDescription={city.description} />
      </Suspense>
    </>
  );
}
