import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import GuideCategoriesSection from "@/components/guides/GuideCategoriesSection";
import GuidesPage from "@/components/guides/GuidesPage";
import { ListingSkeleton } from "@/components/shared/listing";
import {
  CategoryHero,
  CategoryHeroInfo,
  CATEGORY_HERO_IMAGES,
  getGuideCountryHeroInfoProps,
} from "@/components/shared/hero";
import { getWpGuides, getGuideCategories } from "@/lib/api/guides-wp";

interface Props {
  params: Promise<{ country: string }>;
}

/* فعلاً فقط اسلاگ کشورها — اسلاگ پست‌های راهنما در قدم بعدی (صفحه جزئیات) اضافه می‌شود */
export async function generateStaticParams() {
  const { countries } = await getGuideCategories();
  return countries.map((c) => ({ country: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const { countries } = await getGuideCategories();

  const country = countries.find((c) => c.slug === slug);
  if (country) {
    return {
      title: `راهنمای سفر به ${country.name} | سفر بعدی ایرانیان`,
      description:
        country.description ||
        `راهنمای کامل سفر به ${country.name}؛ مقالات، نکته‌ها و تجربه‌های سفر`,
      openGraph: { images: [country.banner || country.image] },
    };
  }

  /* TODO(قدم بعدی): صفحه جزئیات پست راهنمای سفر (مشابه الگوی دوگانه hotels/[country]) */
  return { title: "راهنمای سفر | سفر بعدی ایرانیان" };
}

export default async function GuideCountryPage({ params }: Props) {
  const { country: slug } = await params;
  const { countries, cities } = await getGuideCategories();

  /* ─── حالت اول: اسلاگ کشور → آرشیو راهنماهای کشور ─── */
  const country = countries.find((c) => c.slug === slug);

  if (country) {
    const allGuides = await getWpGuides();
    const countryGuides = allGuides.filter((g) => g.country_slug === country.slug);
    const countryCities = cities.filter((c) => c.countryId === country.id);
    const heroImage = country.banner || country.image || CATEGORY_HERO_IMAGES.guides;
    const heroInfo = getGuideCountryHeroInfoProps(country.name, countryGuides.length);

    return (
      <>
        <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" as="image" href={heroImage} fetchPriority="high" />

        {countryGuides.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "ItemList",
                itemListElement: countryGuides.slice(0, 10).map((guide, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  item: {
                    "@type": "Article",
                    headline: guide.title,
                    description: guide.excerpt || undefined,
                    image: guide.image ?? undefined,
                    datePublished: guide.date ?? undefined,
                  },
                })),
              }),
            }}
          />
        )}

        <CategoryHero
          image={heroImage}
          alt={`راهنمای سفر به ${country.name}`}
          srTitle={`راهنمای سفر به ${country.name} - سفر بعدی ایرانیان`}
        />

        <CategoryHeroInfo
          {...heroInfo}
          description={country.description || heroInfo.description}
        />

        {countryCities.length > 0 && (
          <GuideCategoriesSection
            title={`شهرهای ${country.name}`}
            subtitle="شهر مورد نظر خود را انتخاب کنید"
            citiesOnly
            countries={[{ id: country.id, name: country.name, slug: country.slug, image: country.image }]}
            cities={countryCities}
            initialCountryId={country.id}
            videoSrc={["/videos/destination-intro.webm"]}
            videoPoster="/images/categories/video-poster.webp"
          />
        )}

        <Suspense fallback={<ListingSkeleton />}>
          <GuidesPage data={{ guides: countryGuides }} />
        </Suspense>
      </>
    );
  }

  /* ─── حالت دوم: اسلاگ پست راهنما → صفحه جزئیات (قدم بعدی) ─── */
  notFound();
}
