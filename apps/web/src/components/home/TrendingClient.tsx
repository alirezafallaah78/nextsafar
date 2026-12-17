"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HotelGridCard, TourCard } from "@/components/shared/cards";
import type { Hotel } from "@/types/hotel";

export interface HotelItem {
  id?: number;
  slug: string;
  title: string;
  image: string | null;
  stars: number | null;
  city: string;
  city_slug?: string;
  country_slug?: string;
  category_slug?: string;
  price: number | null;
  rating: number | null;
}

export interface TourItem {
  slug: string;
  title: string;
  image: string | null;
  price: number;
  price_unit: string;
  duration_days: number | null;
  difficulty: string;
  category: string;
  featured: boolean;
}

/* ═══ نسخهٔ Client از SectionHeader — دقیقاً هم‌شکل نسخهٔ اصلی پروژه ═══ */
function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "مشاهده همه",
  className = "",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 mb-5 md:mb-6 ${className}`}
    >
      {/* بلوک عنوان */}
      <div className="min-w-0">
        <h2 className="ns-section-title !mb-1">{title}</h2>
        {subtitle && (
          <p className="text-xs md:text-sm text-text-muted line-clamp-1 md:line-clamp-2">
            {subtitle}
          </p>
        )}
      </div>

      {/* دکمه مشاهده — دقیقاً هم‌شکل سکشن ویزا */}
      {href && (
        <Link
          href={href}
          className="flex items-center gap-1.5 shrink-0 whitespace-nowrap px-3 py-2.5 md:px-4 md:py-2.5 rounded-md border border-border bg-white text-[11px] md:text-xs font-bold text-text-muted hover:border-primary hover:text-primary-dark hover:bg-primary-lightest/30 transition"
        >
          {linkLabel}
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
        </Link>
      )}
    </div>
  );
}

export default function TrendingClient({
  hotels,
  tours,
}: {
  hotels: HotelItem[];
  tours: TourItem[];
}) {
  const convertToHotel = (item: HotelItem): Hotel => ({
    id: item.id || 0,
    title: item.title,
    title_en: "",
    image: item.image || "",
    gallery: [],
    address: item.city,
    stars: item.stars || 0,
    rating: item.rating || 0,
    price_per_night: item.price || 0,
    amenities: [],
    featured: false,
    reviews: 0,
    slug: item.slug,
    country: "",
    city: item.city,
    coordinates: { lat: 0, lng: 0 },
    description: "",
  });

  const containerCls =
    "ns-bleed-x flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-5 md:overflow-visible md:pb-0";

  return (
    <div className="space-y-12">
      {/* ═══ سکشن ۱: تورهای داغ (اول) ═══ */}
      {tours.length > 0 && (
        <div>
          <SectionHeader
            title="تورهای داغ هفته"
            subtitle="بهترین تورها برای سفر بعدی شما"
            href="/tours"
            linkLabel="همه تورها"
          />
          <div className={containerCls}>
            {tours.map((tour) => (
              <TourCard key={tour.slug} tour={tour} />
            ))}
          </div>
        </div>
      )}

      {/* ═══ سکشن ۲: هتل‌های داغ (دوم) ═══ */}
      {hotels.length > 0 && (
        <div>
          <SectionHeader
            title="هتل‌های داغ هفته"
            subtitle="اقامتگاه‌هایی که بیشترین رزرو را دارند"
            href="/hotels"
            linkLabel="همه هتل‌ها"
          />
          <div className={containerCls}>
            {hotels.map((h) => (
              <HotelGridCard key={h.slug} hotel={convertToHotel(h)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
