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

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const has = Boolean(sp.q || sp.checkIn);
  return {
    title: "راهنمای جامع هتل‌ها | سفر بعدی ایرانیان",
    description: "اطلاعات کامل صدها هتل در سراسر جهان.",
    alternates: { canonical: "/hotels" },
    robots: has ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title: "راهنمای جامع هتل‌ها | سفر بعدی ایرانیان",
      description: "اطلاعات کامل هتل‌های داخلی و خارجی با موقعیت دقیق روی نقشه",
      images: [CATEGORY_HERO_IMAGES.hotels],
    },
  };
}

export default async function HotelsRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
  const hasSearch = Boolean(first(sp.q) || first(sp.checkIn));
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
                "@type": "ListItem",
                position: index + 1,
                item: {
                  "@type": "Hotel",
                name: hotel.title,
                image: hotel.image,
                address: { "@type": "PostalAddress", streetAddress: hotel.address },
                starRating: { "@type": "Rating", ratingValue: hotel.stars },
                aggregateRating: hotel.rating
                  ? { "@type": "AggregateRating", ratingValue: hotel.rating, reviewCount: hotel.reviews || 0 }
                  : undefined,
                },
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
        countries={countries.map((c) => ({ id: c.id, name: c.name, slug: c.slug, image: c.image }))}
        cities={cities}
        videoSrc={["/videos/hotel-intro.webm"]}
        videoPoster="/images/categories/video-poster.webp"
      />

      {hasSearch && (
        <div className="ns-container">
          <div className="mb-4 rounded-lg border border-info/20 bg-info/10 px-4 py-3 text-xs md:text-sm text-text-strong leading-6">
            قیمت‌های نمایش‌داده‌شده حدودی است؛ برای <b>موجودی و قیمت دقیق</b>، در صفحهٔ هر هتل
            «استعلام قیمت و رزرو» را ثبت کنید تا کارشناسان ما حداکثر تا ۳۰ دقیقه (ساعات کاری) پاسخ دهند.
          </div>
        </div>
      )}

      <Suspense fallback={<ListingSkeleton />}>
        <HotelsPage data={data} />
      </Suspense>
    </>
  );
}