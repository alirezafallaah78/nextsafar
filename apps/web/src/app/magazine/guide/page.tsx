import type { Metadata } from "next";
import { Suspense } from "react";
import GuidesPage from "@/components/guides/GuidesPage";
import GuideCategoriesSection from "@/components/guides/GuideCategoriesSection";
import {
  CategoryHero,
  CategoryHeroInfo,
  GUIDE_HERO_INFO_PROPS,
  CATEGORY_HERO_IMAGES,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getWpGuides, getGuideCategories } from "@/lib/api/guides-wp";
import type { GuidesData } from "@/types/guide";

export const metadata: Metadata = {
  title: "راهنمای جامع سفر به سراسر جهان | سفر بعدی ایرانیان",
  description:
    "با مقالات تخصصی و تجربیات مسافران، بهترین سفر زندگی خود را برنامه‌ریزی کنید؛ راهنمای کامل سفر به شهرها و کشورهای مختلف.",
  openGraph: {
    title: "راهنمای جامع سفر به سراسر جهان | سفر بعدی ایرانیان",
    description: "راهنماهای کامل سفر به شهرها و کشورهای مختلف؛ جاذبه‌ها، هزینه‌ها و نکته‌های کاربردی",
    images: [CATEGORY_HERO_IMAGES.guides],
  },
};

export default async function TravelGuidesRoute() {
  const [guides, { countries, cities }] = await Promise.all([
    getWpGuides(),
    getGuideCategories(),
  ]);
  const data: GuidesData = { guides };

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" href={CATEGORY_HERO_IMAGES.guides} fetchPriority="high" />

      {guides.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ItemList",
              itemListElement: guides.slice(0, 10).map((guide, index) => ({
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
        image={CATEGORY_HERO_IMAGES.guides}
        alt="راهنمای سفر به سراسر جهان"
        srTitle="راهنمای جامع سفر به شهرها و کشورهای مختلف - سفر بعدی ایرانیان"
      />

      <CategoryHeroInfo {...GUIDE_HERO_INFO_PROPS} />

      <GuideCategoriesSection
        countries={countries.map((c) => ({ id: c.id, name: c.name, slug: c.slug, image: c.image }))}
        cities={cities}
        videoSrc={["/videos/destination-intro.webm"]}
        videoPoster="/images/categories/video-poster.webp"
      />

      <Suspense fallback={<ListingSkeleton />}>
        <GuidesPage data={data} />
      </Suspense>
    </>
  );
}
