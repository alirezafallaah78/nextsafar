import type { Metadata } from "next";
import { Suspense } from "react";
import HotelsPage from "@/components/hotels/HotelsPage";
import HotelCategoriesSection from "@/components/hotels/HotelCategoriesSection";
import {
  CategoryHero,
  CategoryHeroInfo,
  HOTEL_HERO_INFO_PROPS,
  CATEGORY_HERO_IMAGES,
} from "@/components/shared/hero";
import { ListingSkeleton } from "@/components/shared/listing";
import { getWpHotels, getHotelCategories } from "@/lib/api/hotels-wp";
import type { HotelsData } from "@/types/hotel";

export const metadata: Metadata = {
  title: "راهنمای جامع هتل‌ها | سفر بعدی ایرانیان",
  description: "اطلاعات کامل صدها هتل در سراسر جهان.",
  openGraph: {
    title: "راهنمای جامع هتل‌ها | سفر بعدی ایرانیان",
    description: "اطلاعات کامل هتل‌های داخلی و خارجی با موقعیت دقیق روی نقشه",
    images: [CATEGORY_HERO_IMAGES.hotels],
  },
};

export default async function HotelsRoute() {
  const [hotels, { countries, cities }] = await Promise.all([
    getWpHotels(),
    getHotelCategories(),
  ]);
  const data: HotelsData = { hotels };

  return (
    <>
      <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" as="image" href={CATEGORY_HERO_IMAGES.hotels} fetchPriority="high" />

      {hotels.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ItemList",
              itemListElement: hotels.slice(0, 10).map((hotel, index) => ({
                "@type": "Hotel",
                position: index + 1,
                name: hotel.title,
                image: hotel.image,
                address: { "@type": "PostalAddress", streetAddress: hotel.address },
                starRating: { "@type": "Rating", ratingValue: hotel.stars },
                aggregateRating: hotel.rating
                  ? { "@type": "AggregateRating", ratingValue: hotel.rating, reviewCount: hotel.reviews || 0 }
                  : undefined,
              })),
            }),
          }}
        />
      )}

      <CategoryHero
        image={CATEGORY_HERO_IMAGES.hotels}
        alt="هتل‌های لوکس و باکیفیت در سراسر جهان"
        srTitle="رزرو هتل در بهترین مقاصد داخلی و خارجی - سفر بعدی ایرانیان"
      />

      <CategoryHeroInfo {...HOTEL_HERO_INFO_PROPS} />

      <HotelCategoriesSection
        title="دسته‌بندی هتل‌ها"
        subtitle="کشور و شهر مورد نظر خود را انتخاب کنید"
        regions={[]}
        countries={countries.map((c) => ({
          id: c.id,
          regionId: 0,
          name: c.name,
          slug: c.slug,
          image: c.image,
        }))}
        cities={cities}
        videoSrc="/videos/hotel-intro.mp4"
        videoPoster="/images/categories/video-poster.jpg"
      />

      <Suspense fallback={<ListingSkeleton />}>
        <HotelsPage data={data} />
      </Suspense>
    </>
  );
}