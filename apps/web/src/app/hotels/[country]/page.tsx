// src/app/hotel/[country]/page.tsx

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import HotelCategoriesSection from "@/components/hotel/HotelCategoriesSection";
import HotelsPage from "@/components/hotel/HotelsPage";
import HotelDetailPage from "@/components/hotel/single/HotelDetailPage";
import { ListingSkeleton } from "@/components/shared/listing";
import { getPosts, getTerms, getTermImage, getFeaturedImage, getMetaValue } from "@/lib/api/wordpress";
import type { Hotel, HotelsData } from "@/types/hotel";
import { CategoryHero, CategoryHeroInfo } from "@/components/shared/hero";

interface Props {
  params: Promise<{ country: string }>;
}

// ═══════════════════════════════════════════════════════════
// 🏷️ تایپ‌ها
// ═══════════════════════════════════════════════════════════

interface HotelCategoryTerm {
  id: number;
  name: string;
  slug: string;
  parent: number;
  image: string;
  banner: string;
  description: string;
  count: number;
}

// ═══════════════════════════════════════════════════════════
// 🏨 دریافت هتل‌ها از وردپرس
// ═══════════════════════════════════════════════════════════

const getHotelsFromWordPress = unstable_cache(
  async (): Promise<HotelsData> => {
    try {
      const wpHotels = await getPosts<any>("hotel", {
        per_page: 100,
        page: 1,
        orderby: "date",
        order: "desc",
        _embed: true,
      });

      if (!Array.isArray(wpHotels) || wpHotels.length === 0) {
        return { hotels: [] };
      }

      const hotels: Hotel[] = wpHotels.map((post: any) => {
        const nsMeta = post.ns_meta || {};
        return {
          id: post.id,
          title: post.title?.rendered || "",
          title_en: nsMeta.name_en || getMetaValue(post, "name_en", ""),
          slug: post.slug,
          country: nsMeta.country || getMetaValue(post, "country", ""),
          country_slug: nsMeta.country_slug || getMetaValue(post, "country_slug", ""),
          city: nsMeta.city || getMetaValue(post, "city", ""),
          city_slug: nsMeta.city_slug || getMetaValue(post, "city_slug", ""),
          category: nsMeta.hotel_type || getMetaValue(post, "hotel_type", ""),
          stars: Number(nsMeta.stars || getMetaValue(post, "stars", 0)),
          rating: Number(nsMeta.rating || getMetaValue(post, "rating", 0)),
          reviews: Number(nsMeta.reviews || getMetaValue(post, "reviews_count", 0)),
          image: getFeaturedImage(post),
          gallery: [],
          address: nsMeta.address || getMetaValue(post, "address", ""),
          coordinates: {
            lat: Number(nsMeta.latitude || getMetaValue(post, "latitude", 0)),
            lng: Number(nsMeta.longitude || getMetaValue(post, "longitude", 0)),
          },
          amenities: nsMeta.amenities || getMetaValue(post, "amenities", []),
          price_per_night: Number(nsMeta.price || getMetaValue(post, "price", 0)),
          description: post.excerpt?.rendered || "",
          featured: Boolean(nsMeta.featured || getMetaValue(post, "featured", false)),
        };
      });

      return { hotels };
    } catch (error) {
      console.error("Error fetching hotels:", error);
      return { hotels: [] };
    }
  },
  ["hotels-data-wp"],
  { revalidate: 3600, tags: ["hotels"] }
);

// ═══════════════════════════════════════════════════════════
// 🏷️ دریافت دسته‌بندی‌ها
// ═══════════════════════════════════════════════════════════

const getHotelCategories = unstable_cache(
  async (): Promise<{
    countries: HotelCategoryTerm[];
    cities: HotelCategoryTerm[];
  }> => {
    try {
      const allTerms = await getTerms<any>("hotel_category", {
        per_page: 100,
        hide_empty: false,
      });

      if (!Array.isArray(allTerms)) {
        return { countries: [], cities: [] };
      }

      const countries: HotelCategoryTerm[] = allTerms
        .filter((term: any) => term.parent === 0)
        .map((term: any) => ({
          id: term.id,
          name: term.name,
          slug: term.slug,
          parent: 0,
          image: getTermImage(term, 'image'),
          banner: getTermImage(term, 'banner'),
          description: term.ns_description || term.description || '',
          count: term.count || 0,
        }));

      const cities: HotelCategoryTerm[] = allTerms
        .filter((term: any) => term.parent > 0)
        .map((term: any) => ({
          id: term.id,
          name: term.name,
          slug: term.slug,
          parent: term.parent,
          image: getTermImage(term, 'image'),
          banner: getTermImage(term, 'banner'),
          description: term.ns_description || term.description || '',
          count: term.count || 0,
        }));

      return { countries, cities };
    } catch (error) {
      console.error("Error fetching categories:", error);
      return { countries: [], cities: [] };
    }
  },
  ["hotel-categories-wp"],
  { revalidate: 3600, tags: ["hotel-categories"] }
);

// ═══════════════════════════════════════════════════════════
// 🎯 Static Params برای Pre-rendering
// ═══════════════════════════════════════════════════════════

export async function generateStaticParams() {
  const { countries } = await getHotelCategories();
  const { hotels } = await getHotelsFromWordPress();
  
  const countryParams = countries.map(c => ({ country: c.slug }));
  const hotelParams = hotels.map(h => ({ country: h.slug }));
  
  return [...countryParams, ...hotelParams];
}

// ═══════════════════════════════════════════════════════════
// 🎯 Metadata
// ═══════════════════════════════════════════════════════════

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const { countries } = await getHotelCategories();
  const { hotels } = await getHotelsFromWordPress();
  
  // چک کن آیا کشور است؟
  const countryData = countries.find((c: HotelCategoryTerm) => c.slug === country);
  if (countryData) {
    return {
      title: `هتل‌های ${countryData.name} | سفر بعدی ایرانیان`,
      description: `لیست کامل هتل‌های ${countryData.name} با قیمت و امکانات`,
    };
  }
  
  // چک کن آیا هتل است؟
  const hotelData = hotels.find((h: Hotel) => h.slug === country);
  if (hotelData) {
    return {
      title: `${hotelData.title} | رزرو هتل | سفر بعدی ایرانیان`,
      description: `رزرو ${hotelData.title} در ${hotelData.city}، ${hotelData.country}`,
    };
  }
  
  return {
    title: "هتل‌ها | سفر بعدی ایرانیان",
  };
}

// ═══════════════════════════════════════════════════════════
// 📄 صفحه
// ═══════════════════════════════════════════════════════════

export default async function CountryOrHotelPage({ params }: Props) {
  const { country } = await params;
  const { countries, cities } = await getHotelCategories();
  const { hotels } = await getHotelsFromWordPress();
  
  // ─── حالت اول: اسلاگ کشور ───
  const countryData = countries.find((c: HotelCategoryTerm) => c.slug === country);
  
  if (countryData) {
    const countryHotels = hotels.filter(
      (h: Hotel) => h.country_slug === country || h.country === countryData.name
    );
    const countryCities = cities.filter(
      (c: HotelCategoryTerm) => c.parent === countryData.id
    );
    const totalHotels = countryHotels.length;
    const totalCities = countryCities.length;
    
    return (
      <>
        {/* ═══ Preloads ═══ */}
        <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" as="image" href={countryData.image} fetchPriority="high" />
        
        {/* ═══ JSON-LD Structured Data ═══ */}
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
                  aggregateRating: hotel.rating ? {
                    "@type": "AggregateRating",
                    ratingValue: hotel.rating,
                    reviewCount: hotel.reviews || 0,
                  } : undefined,
                })),
              }),
            }}
          />
        )}
        
        <CategoryHero
          image={countryData.banner || countryData.image}
          alt={`هتل‌های ${countryData.name} - سفر بعدی ایرانیان`}
          srTitle={`هتل‌های ${countryData.name} - رزرو هتل در ${countryData.name}`}
        />
        
        <CategoryHeroInfo
          badge="دسته‌بندی"
          title={`هتل‌های ${countryData.name}`}
          description={countryData.description || `بهترین هتل‌های ${countryData.name} را با قیمت مناسب رزرو کنید. ${totalHotels} هتل در ${totalCities} شهر مختلف.`}
          showFeatures={true}
        />
        
        {countryCities.length > 0 && (
          <HotelCategoriesSection
            title={`شهرهای ${countryData.name}`}
            subtitle="شهر مورد نظر خود را انتخاب کنید"
            countries={[countryData]}
            cities={countryCities}
            videoSrc="/videos/hotel-intro.mp4"
            videoPoster="/images/categories/video-poster.jpg"
            basePathByLevel={{ country: "/hotel" }}
          />
        )}
        
        <Suspense fallback={<ListingSkeleton />}>
          <HotelsPage data={{ hotels: countryHotels }} />
        </Suspense>
      </>
    );
  }
  
  // ─── حالت دوم: اسلاگ هتل ───
  const hotelData = hotels.find((h: Hotel) => h.slug === country);
  
  if (hotelData) {
    return <HotelDetailPage hotel={hotelData} />;
  }
  
  // ─── هیچکدام نبود → 404 ───
  notFound();
}