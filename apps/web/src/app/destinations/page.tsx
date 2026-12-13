import type { Metadata } from "next";
import { Suspense } from "react";
import DestinationsPage from "@/components/destinations/DestinationsPage";
import DestinationCategoriesSection from "@/components/destinations/DestinationCategoriesSection";
import {
  CategoryHero,
  CategoryHeroInfo,
  DESTINATION_HERO_INFO_PROPS,
  CATEGORY_HERO_IMAGES,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getWpDestinations, getDestinationCategories } from "@/lib/api/destinations-wp";
import type { DestinationsData } from "@/types/destination";

export const metadata: Metadata = {
  title: "راهنمای جامع مقاصد گردشگری | سفر بعدی ایرانیان",
  description: "زیباترین جاذبه‌های طبیعی، تاریخی و تفریحی ایران و جهان",
  openGraph: {
    title: "راهنمای جامع مقاصد گردشگری | سفر بعدی ایرانیان",
    description: "کشف مقاصد گردشگری، موقعیت دقیق روی نقشه و نظرات مسافران",
    images: [CATEGORY_HERO_IMAGES.destinations],
  },
};

export default async function DestinationsRoute() {
  const [destinations, { countries, cities }] = await Promise.all([
    getWpDestinations(),
    getDestinationCategories(),
  ]);
  const data: DestinationsData = { destinations };

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" href={CATEGORY_HERO_IMAGES.destinations} fetchPriority="high" />

      {destinations.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ItemList",
              itemListElement: destinations.slice(0, 10).map((dest, index) => ({
                "@type": "TouristAttraction",
                position: index + 1,
                name: dest.title,
                image: dest.image,
                address: {
                  "@type": "PostalAddress",
                  streetAddress: dest.address,
                  addressCountry: dest.country_name || dest.country,
                  addressLocality: dest.city_name || dest.city,
                },
                aggregateRating: dest.rating
                  ? { "@type": "AggregateRating", ratingValue: dest.rating, reviewCount: dest.reviews || 0 }
                  : undefined,
              })),
            }),
          }}
        />
      )}

      <CategoryHero
        image={CATEGORY_HERO_IMAGES.destinations}
        alt="مقاصد گردشگری ایران و جهان"
        srTitle="راهنمای جامع مقاصد گردشگری ایران و جهان - سفر بعدی ایرانیان"
      />
      <CategoryHeroInfo {...DESTINATION_HERO_INFO_PROPS} />

      <DestinationCategoriesSection
        title="دسته‌بندی مقاصد"
        subtitle="کشور و شهر مورد نظر خود را انتخاب کنید"
        countries={countries.map((c) => ({ id: c.id, name: c.name, slug: c.slug, image: c.image }))}
        cities={cities}
        videoSrc={["/videos/destination-intro.webm", "/videos/destination-intro.mp4"]}
        videoPoster="/images/categories/destination-poster.webp"
      />

      <Suspense fallback={<ListingSkeleton />}>
        <DestinationsPage data={data} />
      </Suspense>
    </>
  );
}