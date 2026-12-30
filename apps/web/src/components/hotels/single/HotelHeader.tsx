"use client";

import Link from "next/link";
import { MapPin, Star, Home } from "lucide-react";
import BreadcrumbNav from "@/components/shared/common/BreadcrumbNav";
import type { Hotel } from "@/types/hotel";
import { faDigits } from "@/lib/api/hotels";
import DetailActions from "@/components/shared/DetailActions";

interface Props {
  hotel: Hotel;
}

export default function HotelHeader({ hotel }: Props) {
  const countrySlug = hotel.country_slug || hotel.country;
  const citySlug = hotel.city_slug || hotel.city;
  const countryLabel = hotel.country_name || hotel.country;
  const cityLabel = hotel.city_name || hotel.city;

  const breadcrumbItems = [
    { label: "خانه", href: "/", icon: Home },
    { label: "هتل‌ها", href: "/hotels" },
    countrySlug && { label: countryLabel, href: `/hotels/${countrySlug}` },
    citySlug && countrySlug && { label: cityLabel, href: `/hotels/${countrySlug}/${citySlug}` },
    { label: hotel.title, href: "" },
  ].filter(Boolean) as Array<{ label: string; href: string; icon?: any }>;

  const ratingLabel =
    hotel.rating >= 9 ? "عالی" : hotel.rating >= 8 ? "خیلی خوب" : hotel.rating >= 7 ? "خوب" : hotel.rating >= 5 ? "متوسط" : "قابل قبول";

  return (
    <header className="bg-white">
      <div className="ns-container pt-6 md:pt-8 pb-4 md:pb-4">
        <BreadcrumbNav items={breadcrumbItems} />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 lg:gap-6 items-start">
          <div className="min-w-0 space-y-3">
            <h1 className="text-lg md:text-2xl lg:text-3xl font-extrabold text-text-strong leading-tight tracking-tight">
              {hotel.title}
            </h1>

            {hotel.title_en && (
              <p className="text-[11px] md:text-sm text-text-muted" dir="ltr" style={{ fontStyle: "italic" }}>
                {hotel.title_en}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                {hotel.stars > 0 && (
                  <div className="flex gap-0.5">
                    {Array.from({ length: Math.min(hotel.stars, 5) }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 md:w-4 md:h-4 text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                )}

                {hotel.rating > 0 && (
                  <div className="inline-flex items-center gap-1 md:gap-1.5">
                    <span className="px-1.5 py-0.5 md:px-2 md:py-1 rounded-md bg-success/10 border border-success/20 text-[11px] md:text-sm font-black text-success leading-none">
                      {faDigits(hotel.rating.toFixed(1))}
                    </span>
                    <span className="text-[10px] md:text-xs font-bold text-success">{ratingLabel}</span>
                    <span className="text-[9px] md:text-[11px] text-text-muted">
                      ({faDigits((hotel.reviews || 0).toLocaleString())} نظر)
                    </span>
                  </div>
                )}
              </div>

              <div className="inline-flex items-center gap-1 md:gap-1.5 text-[11px] md:text-sm text-text-muted">
                <span dir="ltr" className="truncate max-w-[120px] md:max-w-none">
                  {cityLabel}
                  {countryLabel && `، ${countryLabel}`}
                </span>
                <MapPin className="w-3 h-3 md:w-4 md:h-4 text-primary shrink-0" />
              </div>
            </div>
          </div>

          <DetailActions
            className="hidden lg:inline-flex justify-end shrink-0"
            source="hotels"
            id={hotel.id}
            title={hotel.title}
            image={hotel.image}
            url={`/hotels/${hotel.slug}`}
          />
        </div>
      </div>
    </header>
  );
}