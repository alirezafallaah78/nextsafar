import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import HotelCategoriesSection from "@/components/hotels/HotelCategoriesSection";
import HotelsPage from "@/components/hotels/HotelsPage";
import HotelDetailPage from "@/components/hotels/single/HotelDetailPage";
import { ListingSkeleton } from "@/components/shared/listing";
import { CategoryHero, CategoryHeroInfo } from "@/components/shared/hero";
import {
  getWpHotels,
  getWpHotelBySlug,
  getHotelCategories,
  pickSimilarHotels,
  pickRegionHotels,
} from "@/lib/api/hotels-wp";

interface Props {
  params: Promise<{ country: string }>;
}

export async function generateStaticParams() {
  const [{ countries }, hotels] = await Promise.all([
    getHotelCategories(),
    getWpHotels(),
  ]);
  return [
    ...countries.map((c) => ({ country: c.slug })),
    ...hotels.map((h) => ({ country: h.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const { countries } = await getHotelCategories();

  const country = countries.find((c) => c.slug === slug);
  if (country) {
    return {
      title: `هتل‌های ${country.name} | سفر بعدی ایرانیان`,
      description: `لیست کامل هتل‌های ${country.name} با قیمت و امکانات`,
      openGraph: { images: [country.banner || country.image] },
    };
  }

  const hotel = await getWpHotelBySlug(slug);
  if (hotel) {
    return {
      title: `${hotel.title} | رزرو هتل | سفر بعدی ایرانیان`,
      description:
        hotel.description.slice(0, 160) ||
        `رزرو ${hotel.title} در ${hotel.city_name || hotel.city}، ${hotel.country_name || hotel.country}`,
      openGraph: { title: hotel.title, images: [hotel.image] },
    };
  }

  return { title: "هتل‌ها | سفر بعدی ایرانیان" };
}

export default async function CountryOrHotelPage({ params }: Props) {
  const { country: slug } = await params;
  const { countries, cities } = await getHotelCategories();

  /* ─── حالت اول: اسلاگ کشور ─── */
  const country = countries.find((c) => c.slug === slug);

  if (country) {
    const allHotels = await getWpHotels();
    const countryHotels = allHotels.filter(
      (h) => (h.country_slug || h.country) === country.slug,
    );
    const countryCities = cities.filter((c) => c.countryId === country.id);

    return (
      <>
        <link
          rel="preload"
          href="/fonts/IRANSansX-Bold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          as="image"
          href={country.banner || country.image}
          fetchPriority="high"
        />

        {countryHotels.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "ItemList",
                itemListElement: countryHotels.slice(0, 10).map((hotel, index) => ({
                  "@type": "Hotel",
                  position: index + 1,
                  name: hotel.title,
                  image: hotel.image,
                  address: { "@type": "PostalAddress", streetAddress: hotel.address },
                  starRating: { "@type": "Rating", ratingValue: hotel.stars },
                  aggregateRating: hotel.rating
                    ? {
                        "@type": "AggregateRating",
                        ratingValue: hotel.rating,
                        reviewCount: hotel.reviews || 0,
                      }
                    : undefined,
                })),
              }),
            }}
          />
        )}

        <CategoryHero
          image={country.banner || country.image}
          alt={`هتل‌های ${country.name} - سفر بعدی ایرانیان`}
          srTitle={`هتل‌های ${country.name} - رزرو هتل در ${country.name}`}
        />

        <CategoryHeroInfo
          badge="دسته‌بندی"
          title={`هتل‌های ${country.name}`}
          description={
            country.description ||
            `بهترین هتل‌های ${country.name} را با قیمت مناسب رزرو کنید. ${countryHotels.length} هتل در ${countryCities.length} شهر مختلف.`
          }
          showFeatures={true}
        />

        {countryCities.length > 0 && (
          <HotelCategoriesSection
            title={`شهرهای ${country.name}`}
            subtitle="شهر مورد نظر خود را انتخاب کنید"
            regions={[]}
            countries={[
              {
                id: country.id,
                regionId: 0,
                name: country.name,
                slug: country.slug,
                image: country.image,
              },
            ]}
            cities={countryCities}
            initialCountryId={country.id}
            videoSrc="/videos/hotel-intro.mp4"
            videoPoster="/images/categories/video-poster.jpg"
          />
        )}

        <Suspense fallback={<ListingSkeleton />}>
          <HotelsPage data={{ hotels: countryHotels }} />
        </Suspense>
      </>
    );
  }

  /* ─── حالت دوم: اسلاگ هتل → صفحه پست ─── */
  const hotel = await getWpHotelBySlug(slug);
  if (hotel) {
    const all = await getWpHotels();
    return (
      <HotelDetailPage
        hotel={hotel}
        similarHotels={pickSimilarHotels(hotel, all)}
        regionHotels={pickRegionHotels(hotel, all)}
      />
    );
  }

  notFound();
}